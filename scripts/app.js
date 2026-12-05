(function () {
  'use strict';

  const D = window.EkaPaaraData;

  function nowTimeLabel() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function makeSampleSvgUrl(label, blurry) {
    const bg = blurry ? '#D9D4C8' : '#FFFFFF';
    const stroke = blurry ? '#8E8B82' : '#0B6B66';
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">' +
      '<rect width="240" height="160" rx="10" fill="' + bg + '" stroke="' + stroke + '" stroke-width="3"/>' +
      '<rect x="18" y="20" width="52" height="62" rx="4" fill="#E7F2F1" stroke="' + stroke + '" stroke-width="1.5"/>' +
      '<rect x="84" y="24" width="132" height="12" rx="3" fill="' + stroke + '" opacity="0.8"/>' +
      '<rect x="84" y="46" width="106" height="9" rx="3" fill="#5F6B6A" opacity="0.6"/>' +
      '<rect x="84" y="64" width="90" height="9" rx="3" fill="#5F6B6A" opacity="0.5"/>' +
      '<text x="18" y="114" font-family="sans-serif" font-size="12" font-weight="700" fill="#202A2A">' + label + '</text>' +
      '<text x="18" y="136" font-family="monospace" font-size="11" fill="#5F6B6A">REF: 2023-SL-88412</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function createFreshSession(lang) {
    return {
      id: 'req-active-' + Date.now(),
      serviceId: 'transcript',
      title: {
        en: 'New Government Errand',
        si: 'නව රාජ්‍ය සේවා ඉල්ලීම',
        ta: 'புதிய அரச சேவை கோரிக்கை',
      },
      office: 'EkaPaara Guided Assistant (Demo)',
      stage: D.TRANSCRIPT_STAGES.IDLE,
      university: '',
      gradYear: '',
      messages: [
        {
          id: 'welcome-1',
          sender: 'assistant',
          time: nowTimeLabel(),
          text: D.buildWelcomeMessage(lang),
        },
      ],
      quickReplies: [
        'I need my university transcript for overseas studies',
        'Police clearance certificate',
        'Renew my National ID (NIC)',
      ],
      steps: D.createInitialSteps({ understand: 'in_progress' }),
      expandedSteps: { understand: true },
      expandedSources: {},
      documentState: null,
      approvalState: null,
      passData: null,
    };
  }

  function detectIntent(text) {
    const lower = text.toLowerCase();
    if (
      lower.includes('transcript') ||
      lower.includes('university') ||
      lower.includes('degree') ||
      lower.includes('moratuwa') ||
      lower.includes('peradeniya') ||
      lower.includes('colombo') ||
      lower.includes('kelaniya') ||
      lower.includes('විශ්වවිද්‍යාල') ||
      lower.includes('பல்கலைக்கழக')
    ) {
      return 'transcript';
    }
    if (
      lower.includes('police') ||
      lower.includes('clearance') ||
      lower.includes('පොලිස්') ||
      lower.includes('காவல்துறை')
    ) {
      return 'police';
    }
    if (
      lower.includes('nic') ||
      lower.includes('identity') ||
      lower.includes('id renewal') ||
      lower.includes('හැඳුනුම්පත') ||
      lower.includes('அடையாள அட்டை')
    ) {
      return 'nic';
    }
    if (
      lower.includes('utility') ||
      lower.includes('ceb') ||
      lower.includes('water') ||
      lower.includes('electric') ||
      lower.includes('bill') ||
      lower.includes('විදුලි') ||
      lower.includes('மின்சார')
    ) {
      return 'utility';
    }
    return 'unclear';
  }

  function matchUniversity(text) {
    const lower = text.toLowerCase();
    const matched = D.UNIVERSITIES.find(function (u) {
      return lower.includes(u.toLowerCase().replace('university of ', ''));
    });
    return matched || (text.trim().length >= 3 ? text.trim() : '');
  }

  function matchYear(text) {
    const match = text.match(/\b(19\d{2}|20\d{2})\b/);
    return match ? match[1] : '';
  }

  // Application State
  const state = {
    lang: 'en',
    currentView: 'home', // 'home' | 'chat' | 'pass' | 'requests'
    mobileTab: 'chat', // 'chat' | 'progress'
    homeDraft: '',
    chatDraft: '',
    isWorking: false,
    workingSteps: [],
    workingTimer: null,
    msgCounter: 10,
    session: createFreshSession('en'),
    recentRequests: D.INITIAL_RECENT_REQUESTS.slice(),
    selectedPassOverride: null,
    checkedPassItems: {},
    passSavedToast: false,
    speechModalOpen: false,
    speechTarget: 'home',
    speechStatus: 'idle', // 'idle' | 'listening' | 'unsupported' | 'denied'
    recognition: null,
  };

  function nextMsgId() {
    state.msgCounter += 1;
    return 'msg-' + state.msgCounter;
  }

  function t() {
    return D.TRANSLATIONS[state.lang] || D.TRANSLATIONS.en;
  }

  function getActiveTitleText() {
    const title = state.session.title;
    if (typeof title === 'string') return title;
    return title[state.lang] || title.en;
  }

  function getActiveStatusBadge() {
    const active = state.session.steps.find(function (s) {
      return s.status !== 'done' && s.status !== 'pending';
    });
    if (active) return active.status;
    if (state.session.passData) return 'done';
    return 'in_progress';
  }

  // DOM helpers
  function h(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        const val = attrs[key];
        if (val === undefined || val === null || val === false) return;
        if (key === 'className') {
          node.className = val;
        } else if (key === 'style' && typeof val === 'object') {
          Object.assign(node.style, val);
        } else if (key.startsWith('on') && typeof val === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else if (key === 'checked') {
          node.checked = Boolean(val);
        } else if (key === 'disabled') {
          node.disabled = Boolean(val);
        } else {
          node.setAttribute(key, val === true ? '' : String(val));
        }
      });
    }
    if (children !== undefined && children !== null) {
      const list = Array.isArray(children) ? children : [children];
      list.forEach(function (child) {
        if (child === undefined || child === null || child === false) return;
        if (typeof child === 'string' || typeof child === 'number') {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      });
    }
    return node;
  }

  function svgEl(markup) {
    const span = document.createElement('span');
    span.innerHTML = markup;
    return span.firstElementChild;
  }

  function statusBadgeEl(status, label) {
    const icons = {
      done: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      in_progress:
        '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.8"/><path d="M8 5V8.5L10.2 9.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      approval:
        '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.2L14 13H2L8 2.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 6.5V9.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="11.2" r="0.8" fill="currentColor"/></svg>',
      attention:
        '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.8"/><path d="M8 5V8.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="11.1" r="0.9" fill="currentColor"/></svg>',
      pending:
        '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="4.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 2.5"/></svg>',
    };
    return h('span', { className: 'ek-badge ek-badge--' + status }, [
      svgEl(icons[status] || icons.pending),
      h('span', null, label),
    ]);
  }

  function navIconEl(name) {
    const map = {
      home: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H15V14.5H9V21H4C3.45 21 3 20.55 3 20V10.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      chat: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 5.5C4 4.67 4.67 4 5.5 4H18.5C19.33 4 20 4.67 20 5.5V15.5C20 16.33 19.33 17 18.5 17H9L4 21V5.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
      pass: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2.5" stroke="currentColor" stroke-width="1.8"/><path d="M8 9H16M8 13H13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="16.5" r="1.5" fill="currentColor"/></svg>',
      requests:
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7H19M5 12H19M5 17H14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    };
    return svgEl(map[name] || map.home);
  }

  // Actions
  function runWithWorking(stepsList, callback) {
    if (state.workingTimer) clearTimeout(state.workingTimer);
    state.isWorking = true;
    state.workingSteps = stepsList;
    render();
    state.workingTimer = setTimeout(function () {
      state.isWorking = false;
      state.workingSteps = [];
      callback();
      render();
    }, 620);
  }

  function resetSession(targetView) {
    if (state.workingTimer) clearTimeout(state.workingTimer);
    state.isWorking = false;
    state.workingSteps = [];
    state.session = createFreshSession(state.lang);
    state.homeDraft = '';
    state.chatDraft = '';
    state.selectedPassOverride = null;
    state.checkedPassItems = {};
    state.mobileTab = 'chat';
    state.currentView = targetView || 'home';
    render();
  }

  function processUserMessage(rawText, forceFreshTranscript) {
    const text = (rawText || '').trim();
    if (!text) return;

    const userMsg = {
      id: nextMsgId(),
      sender: 'user',
      time: nowTimeLabel(),
      text: text,
    };

    if (forceFreshTranscript) {
      state.session = createFreshSession(state.lang);
    }

    const activeStage = state.session.stage;

    if (activeStage === D.TRANSCRIPT_STAGES.IDLE) {
      const intent = forceFreshTranscript ? 'transcript' : detectIntent(text);

      if (intent === 'transcript') {
        const detectedUni = matchUniversity(text);
        const isGenericPrompt =
          text.toLowerCase().includes('university transcript') ||
          text.toLowerCase().includes('overseas') ||
          text.toLowerCase().includes('transcript');

        state.session.serviceId = 'transcript';
        state.session.title = {
          en: 'University Transcript (Overseas)',
          si: 'විශ්වවිද්‍යාල Transcript (විදේශ)',
          ta: 'பல்கலைக்கழக Transcript (வெளிநாடு)',
        };
        state.session.office = 'University Examinations Division (Demo)';
        if (forceFreshTranscript) {
          state.session.messages = [userMsg];
        } else {
          state.session.messages.push(userMsg);
        }
        state.session.quickReplies = [];
        state.session.steps = D.createInitialSteps({ understand: 'in_progress' });
        state.session.expandedSteps = { understand: true };

        runWithWorking(
          ['Understanding your request…', 'Checking overseas transcript rules…'],
          function () {
            if (!isGenericPrompt && D.UNIVERSITIES.includes(detectedUni)) {
              state.session.university = detectedUni;
              state.session.stage = D.TRANSCRIPT_STAGES.ASK_YEAR;
              state.session.quickReplies = D.GRADUATION_YEARS;
              state.session.messages.push({
                id: nextMsgId(),
                sender: 'assistant',
                time: nowTimeLabel(),
                text: D.buildQuestionYear(detectedUni, state.lang),
              });
            } else {
              state.session.stage = D.TRANSCRIPT_STAGES.ASK_UNIVERSITY;
              state.session.quickReplies = D.UNIVERSITIES;
              state.session.messages.push({
                id: nextMsgId(),
                sender: 'assistant',
                time: nowTimeLabel(),
                text: D.buildQuestionUniversity(state.lang),
              });
            }
          }
        );
        return;
      }

      if (intent === 'police' || intent === 'nic') {
        const reply = D.buildSecondaryFlowReply(intent, state.lang);
        state.session.serviceId = intent;
        state.session.title =
          intent === 'police'
            ? {
                en: 'Police Clearance Certificate',
                si: 'පොලිස් නිෂ්කාශන වාර්තාව',
                ta: 'காவல்துறை நற்சான்றிதழ்',
              }
            : {
                en: 'National ID (NIC) Renewal',
                si: 'ජාතික හැඳුනුම්පත අලුත් කිරීම',
                ta: 'NIC புதுப்பிப்பு',
              };
        state.session.office = reply.source.officeName;
        state.session.messages.push(userMsg);
        state.session.quickReplies = [];

        runWithWorking(
          ['Identifying responsible office…', 'Fetching official checklist…'],
          function () {
            state.session.messages.push({
              id: nextMsgId(),
              sender: 'assistant',
              time: nowTimeLabel(),
              text: reply.text,
              source: reply.source,
            });
            state.session.quickReplies = reply.quickReplies;
            state.session.steps = D.createInitialSteps({
              understand: 'done',
              requirements: 'in_progress',
            });
            state.session.expandedSteps = { requirements: true };
          }
        );
        return;
      }

      if (intent === 'utility') {
        state.session.serviceId = 'utility';
        state.session.title = {
          en: 'Utility Issue Check',
          si: 'විදුලි / ජල ගැටලුව',
          ta: 'மின்சாரம் / நீர் புகார்',
        };
        state.session.messages.push(userMsg);
        state.session.quickReplies = [];
        runWithWorking(['Checking CEB / Water Board connector…'], function () {
          state.session.messages.push({
            id: nextMsgId(),
            sender: 'assistant',
            time: nowTimeLabel(),
            text: D.buildUnavailableMessage(text, state.lang),
          });
          state.session.quickReplies = [
            'I need my university transcript for overseas studies',
            'Police clearance certificate',
          ];
          state.session.steps = D.createInitialSteps({
            understand: 'done',
            requirements: 'attention',
          });
          state.session.expandedSteps = { requirements: true };
        });
        return;
      }

      // Unclear message recovery
      state.session.messages.push(userMsg);
      state.session.quickReplies = [];
      runWithWorking(['Reading your message…'], function () {
        state.session.messages.push({
          id: nextMsgId(),
          sender: 'assistant',
          time: nowTimeLabel(),
          text: D.buildUnclearMessage(state.lang),
        });
        state.session.quickReplies = [
          'I need my university transcript for overseas studies',
          'Police clearance certificate',
          'Renew my National ID (NIC)',
        ];
        state.session.steps = D.createInitialSteps({ understand: 'attention' });
        state.session.expandedSteps = { understand: true };
      });
      return;
    }

    if (text.toLowerCase().includes('switch to university transcript')) {
      processUserMessage('I need my university transcript for overseas studies', true);
      return;
    }

    if (activeStage === D.TRANSCRIPT_STAGES.ASK_UNIVERSITY) {
      const uni = matchUniversity(text);
      if (!uni) {
        state.session.messages.push(userMsg);
        state.session.quickReplies = [];
        runWithWorking(['Checking university name…'], function () {
          state.session.messages.push({
            id: nextMsgId(),
            sender: 'assistant',
            time: nowTimeLabel(),
            text: D.buildQuestionUniversity(state.lang),
          });
          state.session.quickReplies = D.UNIVERSITIES;
        });
        return;
      }

      const office = D.getOfficeInfo(uni);
      state.session.university = uni;
      state.session.office = office.officeName;
      state.session.messages.push(userMsg);
      state.session.quickReplies = [];

      runWithWorking(['Looking up ' + uni + ' records office…'], function () {
        state.session.stage = D.TRANSCRIPT_STAGES.ASK_YEAR;
        state.session.quickReplies = D.GRADUATION_YEARS;
        state.session.messages.push({
          id: nextMsgId(),
          sender: 'assistant',
          time: nowTimeLabel(),
          text: D.buildQuestionYear(uni, state.lang),
        });
      });
      return;
    }

    if (activeStage === D.TRANSCRIPT_STAGES.ASK_YEAR) {
      const year = matchYear(text);
      if (!year) {
        state.session.messages.push(userMsg);
        state.session.quickReplies = [];
        runWithWorking(['Checking graduation year…'], function () {
          state.session.messages.push({
            id: nextMsgId(),
            sender: 'assistant',
            time: nowTimeLabel(),
            text: D.buildQuestionYear(state.session.university, state.lang),
          });
          state.session.quickReplies = D.GRADUATION_YEARS;
        });
        return;
      }

      state.session.gradYear = year;
      state.session.messages.push(userMsg);
      state.session.quickReplies = [];

      runWithWorking(
        [
          'Checking ' + state.session.university + ' official requirements…',
          'Preparing document readability checker…',
        ],
        function () {
          const reqPayload = D.buildRequirementsPayload(
            state.session.university,
            year,
            state.lang
          );
          state.session.stage = D.TRANSCRIPT_STAGES.REQUIREMENTS_SHOWN;
          state.session.steps = D.createInitialSteps({
            understand: 'done',
            requirements: 'done',
            documents: 'in_progress',
          });
          state.session.expandedSteps = { documents: true };
          state.session.messages.push({
            id: nextMsgId(),
            sender: 'assistant',
            time: nowTimeLabel(),
            text: reqPayload.text,
            source: reqPayload.source,
            widget: 'document_upload',
          });
        }
      );
      return;
    }

    // Later-stage follow-up
    state.session.messages.push(userMsg);
    runWithWorking(['Checking your current request…'], function () {
      let guidance = D.buildUnclearMessage(state.lang);
      if (activeStage === D.TRANSCRIPT_STAGES.REQUIREMENTS_SHOWN) {
        guidance =
          'Please choose a file from your device or tap "Use clear sample" in the document check card above.';
      } else if (activeStage === D.TRANSCRIPT_STAGES.AWAITING_APPROVAL) {
        guidance =
          'Your draft application is waiting for your decision above. Tap "Approve & submit (Demo)" or "Go back & edit".';
      } else if (activeStage === D.TRANSCRIPT_STAGES.COMPLETED) {
        guidance =
          'Your One-Trip Pass is ready! Tap "One-Trip Pass" in the navigation or below to view and save it.';
      }
      state.session.messages.push({
        id: nextMsgId(),
        sender: 'assistant',
        time: nowTimeLabel(),
        text: guidance,
      });
    });
  }

  function handleFileSelected(file) {
    if (!file) return;
    const tooLarge = file.size > 10 * 1024 * 1024;
    const supported =
      file.type.startsWith('image/') ||
      file.type === 'application/pdf' ||
      /\.(jpg|jpeg|png|webp|pdf)$/i.test(file.name);

    const sizeLabel = Math.max(1, Math.round(file.size / 1024)) + ' KB';

    if (tooLarge || !supported) {
      state.session.documentState = {
        fileName: file.name,
        fileSizeLabel: sizeLabel,
        status: 'error',
        previewUrl: null,
        confirmed: false,
      };
      state.session.steps = D.createInitialSteps({
        understand: 'done',
        requirements: 'done',
        documents: 'attention',
      });
      state.session.expandedSteps = { documents: true };
      render();
      return;
    }

    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    state.session.documentState = {
      fileName: file.name,
      fileSizeLabel: sizeLabel,
      status: 'readable',
      previewUrl: previewUrl,
      confirmed: false,
    };
    state.session.steps = D.createInitialSteps({
      understand: 'done',
      requirements: 'done',
      documents: 'in_progress',
    });
    state.session.expandedSteps = { documents: true };
    render();
  }

  function handleTrySampleDoc(mode) {
    if (mode === 'readable') {
      state.session.documentState = {
        fileName: 'Degree_Certificate_Sample.png',
        fileSizeLabel: '420 KB (Demo sample)',
        status: 'readable',
        previewUrl: makeSampleSvgUrl('DEGREE CERTIFICATE', false),
        confirmed: false,
      };
      state.session.steps = D.createInitialSteps({
        understand: 'done',
        requirements: 'done',
        documents: 'in_progress',
      });
    } else if (mode === 'retake') {
      state.session.documentState = {
        fileName: 'Blurry_NIC_Photo_Sample.jpg',
        fileSizeLabel: '310 KB (Demo sample)',
        status: 'retake',
        previewUrl: makeSampleSvgUrl('BLURRY / DIM SCAN', true),
        confirmed: false,
      };
      state.session.steps = D.createInitialSteps({
        understand: 'done',
        requirements: 'done',
        documents: 'attention',
      });
    } else {
      state.session.documentState = {
        fileName: 'Corrupted_Scan_File.bin',
        fileSizeLabel: '14.2 MB (Simulated error)',
        status: 'error',
        previewUrl: null,
        confirmed: false,
      };
      state.session.steps = D.createInitialSteps({
        understand: 'done',
        requirements: 'done',
        documents: 'attention',
      });
    }
    state.session.expandedSteps = { documents: true };
    render();
  }

  function handleContinueAfterDocument() {
    if (!state.session.documentState || state.session.documentState.status !== 'readable') return;
    const uni = state.session.university || 'University of Moratuwa';
    const year = state.session.gradYear || '2023';
    const docName = state.session.documentState.fileName;
    const office = D.getOfficeInfo(uni);

    state.session.documentState.confirmed = true;
    state.session.steps = D.createInitialSteps({
      understand: 'done',
      requirements: 'done',
      documents: 'done',
      prepare: 'in_progress',
    });
    state.session.expandedSteps = { prepare: true };

    runWithWorking(
      ['Preparing draft application form…', 'Checking available counter appointment slots…'],
      function () {
        state.session.stage = D.TRANSCRIPT_STAGES.AWAITING_APPROVAL;
        state.session.approvalState = {
          approved: false,
          whatHappens:
            'Submit your simulated overseas transcript request and reserve a counter visit at ' +
            uni +
            '.',
          infoIncluded:
            'University: ' +
            uni +
            ' • Graduation Year: ' +
            year +
            ' • Attached document: ' +
            docName +
            ' (local demo only)',
          recipient: office.officeName,
          feeAndSlot: office.fee + ' • Proposed slot: Tuesday, 15 Dec 2026, 9:30 AM – 10:00 AM',
        };
        state.session.steps = D.createInitialSteps({
          understand: 'done',
          requirements: 'done',
          documents: 'done',
          prepare: 'done',
          approve: 'approval',
        });
        state.session.expandedSteps = { approve: true };
        state.session.messages.push({
          id: nextMsgId(),
          sender: 'assistant',
          time: nowTimeLabel(),
          text: D.buildApprovalIntro(uni, year, docName, state.lang),
          widget: 'approval_card',
        });
      }
    );
  }

  function handleApproveSubmission() {
    const uni = state.session.university || 'University of Moratuwa';
    const year = state.session.gradYear || '2023';
    const office = D.getOfficeInfo(uni);
    const refNo = 'EP-TR-2026-4819';

    const newPassData = {
      referenceNumber: refNo,
      officeName: office.officeName,
      officeAddress: office.address,
      appointmentDate: 'Tuesday, 15 Dec 2026',
      appointmentTime: '9:30 AM – 10:00 AM',
      feeNote: office.fee + ' (pay at university shroff counter — demo)',
      instructions:
        'Arrive 15 minutes before your slot and present reference ' +
        refNo +
        ' at ' +
        office.counter +
        '. Bring originals for verification.',
      checklist: [
        'Original Degree Certificate or Student Record Book (' + uni + ', ' + year + ')',
        'Original National Identity Card (NIC) or Passport + 1 photocopy',
        'Printed or phone copy of your One-Trip Pass (' + refNo + ')',
        'Sealed envelope mailing address for the overseas university',
        'Counter fee estimate (demo): ' + office.fee,
      ],
    };

    state.session.approvalState.approved = true;
    state.session.steps = D.createInitialSteps({
      understand: 'done',
      requirements: 'done',
      documents: 'done',
      prepare: 'done',
      approve: 'done',
      book: 'in_progress',
    });
    state.session.expandedSteps = { book: true };

    runWithWorking(
      ['Submitting simulated application…', 'Booking counter appointment & generating One-Trip Pass…'],
      function () {
        state.session.stage = D.TRANSCRIPT_STAGES.COMPLETED;
        state.session.passData = newPassData;
        state.session.steps = D.createInitialSteps({
          understand: 'done',
          requirements: 'done',
          documents: 'done',
          prepare: 'done',
          approve: 'done',
          book: 'done',
          ready: 'done',
        });
        state.session.expandedSteps = { ready: true };
        state.session.messages.push({
          id: nextMsgId(),
          sender: 'assistant',
          time: nowTimeLabel(),
          text: D.buildConfirmation(uni, refNo, state.lang),
          widget: 'pass_ready',
        });

        state.recentRequests = [
          {
            id: state.session.id,
            serviceId: 'transcript',
            title: {
              en: 'University Transcript (' + uni + ', ' + year + ')',
              si: 'විශ්වවිද්‍යාල Transcript (' + uni + ', ' + year + ')',
              ta: 'பல்கலைக்கழக Transcript (' + uni + ', ' + year + ')',
            },
            office: office.officeName,
            updatedLabel: 'Just now',
            statusBadge: 'done',
            hasPass: true,
            passData: newPassData,
          },
        ].concat(
          state.recentRequests.filter(function (r) {
            return r.id !== state.session.id;
          })
        );
      }
    );
  }

  function handleGoBackApproval() {
    state.session.stage = D.TRANSCRIPT_STAGES.ASK_UNIVERSITY;
    state.session.quickReplies = D.UNIVERSITIES;
    state.session.approvalState = null;
    state.session.steps = D.createInitialSteps({
      understand: 'in_progress',
      requirements: 'pending',
      documents: 'pending',
      prepare: 'pending',
    });
    state.session.expandedSteps = { understand: true };
    state.session.messages.push({
      id: nextMsgId(),
      sender: 'assistant',
      time: nowTimeLabel(),
      text: 'No problem — nothing was submitted. You can upload a different document above or select a university below.',
    });
    render();
  }

  // Speech recognition
  function stopSpeech() {
    if (state.recognition) {
      try {
        state.recognition.stop();
      } catch (e) {
        // ignore
      }
    }
    if (state.speechStatus === 'listening') {
      state.speechStatus = 'idle';
    }
  }

  function startSpeech(target) {
    state.speechTarget = target;
    state.speechModalOpen = true;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      state.speechStatus = 'unsupported';
      render();
      return;
    }

    try {
      const langInfo = D.LANGUAGES.find(function (l) {
        return l.code === state.lang;
      });
      const rec = new SpeechRec();
      rec.lang = langInfo ? langInfo.speechLang : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      state.speechStatus = 'listening';
      state.recognition = rec;

      rec.onresult = function (event) {
        const spoken = event.results && event.results[0] && event.results[0][0]
          ? event.results[0][0].transcript.trim()
          : '';
        state.speechStatus = 'idle';
        state.speechModalOpen = false;
        if (spoken) {
          if (state.speechTarget === 'home') {
            state.homeDraft = spoken;
          } else {
            processUserMessage(spoken, false);
          }
        }
        render();
      };

      rec.onerror = function (event) {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          state.speechStatus = 'denied';
        } else {
          state.speechStatus = 'unsupported';
        }
        render();
      };

      rec.onend = function () {
        if (state.speechStatus === 'listening') {
          state.speechStatus = 'idle';
          render();
        }
      };

      rec.start();
    } catch (e) {
      state.speechStatus = 'unsupported';
    }
    render();
  }

  function downloadPassHtml(passData) {
    const tr = t();
    const items = passData.checklist
      .map(function (c) {
        return '<li style="margin-bottom:8px;">&#9744; ' + c + '</li>';
      })
      .join('');

    const html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"/>' +
      '<title>EkaPaara One-Trip Pass - ' + passData.referenceNumber + '</title>' +
      '<style>body{font-family:system-ui,-apple-system,sans-serif;background:#FAF8F2;color:#202A2A;padding:24px;}' +
      '.card{max-width:680px;margin:0 auto;background:#fff;border:1px solid #C9C5B8;border-radius:16px;overflow:hidden;}' +
      '.banner{background:#0B6B66;color:#fff;padding:20px 24px;}.body{padding:24px;line-height:1.55;}' +
      '.box{background:#FAF8F2;border:1px solid #E0DDD3;border-radius:12px;padding:14px 16px;margin:14px 0;}' +
      '.note{background:#FDF5E4;border:1px solid #F2D399;color:#8A5B06;padding:10px 14px;border-radius:10px;font-size:13px;}</style></head>' +
      '<body><div class="card"><div class="banner"><div style="font-size:12px;opacity:0.9;">EkaPaara — Prototype Demo Pass</div>' +
      '<h1 style="margin:6px 0 0;font-size:22px;">' + tr.pass.title + '</h1></div>' +
      '<div class="body"><div class="note">' + tr.prototypeBanner + '</div>' +
      '<div class="box"><div><strong>' + tr.pass.referenceLabel + ':</strong> ' + passData.referenceNumber + '</div>' +
      '<div><strong>' + tr.pass.appointmentLabel + ':</strong> ' + passData.appointmentDate + ' • ' + passData.appointmentTime + '</div>' +
      '<div><strong>' + tr.pass.officeLabel + ':</strong> ' + passData.officeName + ', ' + passData.officeAddress + '</div></div>' +
      '<h3>' + tr.pass.checklistHeading + '</h3><ul style="padding-left:18px;">' + items + '</ul>' +
      '<div class="box"><strong>' + tr.pass.instructionsHeading + '</strong>' +
      '<p style="margin:6px 0 0;">' + passData.instructions + '</p>' +
      '<p style="margin:6px 0 0;"><strong>Fee (Demo):</strong> ' + passData.feeNote + '</p></div></div></div></body></html>';

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'EkaPaara-Pass-' + passData.referenceNumber + '.html';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    state.passSavedToast = true;
    render();
    setTimeout(function () {
      state.passSavedToast = false;
      render();
    }, 4000);
  }

  function renderDecorativeQr(seed) {
    const cells = [];
    for (let row = 0; row < 9; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const inCorner = (row < 3 && col < 3) || (row < 3 && col > 5) || (row > 5 && col < 3);
        const hash = (seed.charCodeAt((row * 9 + col) % seed.length) + row * 7 + col * 13) % 3;
        if (inCorner || hash === 0) {
          cells.push(
            '<rect x="' + (8 + col * 10) + '" y="' + (8 + row * 10) + '" width="8" height="8" rx="1.5" fill="#202A2A"/>'
          );
        }
      }
    }
    return svgEl(
      '<svg width="106" height="106" viewBox="0 0 106 106" fill="none" role="img" aria-label="Decorative appointment badge graphic">' +
        '<rect width="106" height="106" rx="10" fill="#FFFFFF" stroke="#E0DDD3"/>' +
        cells.join('') +
        '</svg>'
    );
  }

  // View Builders
  function renderRequestCard(req, isCurrent) {
    const tr = t();
    const titleText = typeof req.title === 'string' ? req.title : req.title[state.lang] || req.title.en;

    return h('article', { className: 'ek-card ek-request-card' }, [
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '0.35rem', minWidth: '0' } }, [
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' } }, [
          h('h3', { style: { margin: '0', fontSize: 'var(--text-base)' } }, titleText),
          isCurrent &&
            h(
              'span',
              {
                style: {
                  fontSize: 'var(--text-xs)',
                  fontWeight: '600',
                  padding: '0.15rem 0.55rem',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--color-teal-soft)',
                  color: 'var(--color-teal)',
                },
              },
              tr.requests.activeBadge
            ),
        ]),
        h(
          'p',
          { style: { margin: '0', fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } },
          req.office + ' • ' + req.updatedLabel
        ),
        h('div', { style: { marginTop: '0.2rem' } }, [
          statusBadgeEl(req.statusBadge, tr.progress.statuses[req.statusBadge] || tr.progress.statuses.in_progress),
        ]),
      ]),
      h('div', { style: { display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' } }, [
        req.hasPass &&
          req.passData &&
          h(
            'button',
            {
              type: 'button',
              className: 'ek-btn ek-btn--soft ek-btn--sm',
              onClick: function () {
                state.selectedPassOverride = req.passData;
                state.currentView = 'pass';
                render();
              },
            },
            tr.home.viewPass
          ),
        h(
          'button',
          {
            type: 'button',
            className: 'ek-btn ek-btn--secondary ek-btn--sm',
            onClick: function () {
              if (!isCurrent && req.hasPass && req.passData) {
                state.selectedPassOverride = req.passData;
                state.currentView = 'pass';
              } else {
                state.selectedPassOverride = null;
                state.currentView = 'chat';
              }
              render();
            },
          },
          tr.home.openRequest
        ),
      ]),
    ]);
  }

  function renderHomeView() {
    const tr = t();
    const shortcuts = [
      { key: 'transcript', icon: '🎓' },
      { key: 'police', icon: '🛡️' },
      { key: 'nic', icon: '🪪' },
      { key: 'utility', icon: '⚡' },
    ];

    const inputEl = h('input', {
      type: 'text',
      className: 'ek-prompt-input',
      value: state.homeDraft,
      placeholder: tr.home.inputPlaceholder,
      'aria-label': tr.home.title,
      onInput: function (e) {
        state.homeDraft = e.target.value;
        const submitBtn = document.getElementById('ek-home-submit');
        if (submitBtn) submitBtn.disabled = !state.homeDraft.trim();
      },
    });
    inputEl.value = state.homeDraft;

    return h('div', { className: 'ek-home' }, [
      h('section', { className: 'ek-hero' }, [
        h('div', { className: 'ek-hero__eyebrow' }, [
          h('span', { 'aria-hidden': 'true' }, '●'),
          h('span', null, tr.home.eyebrow),
        ]),
        h('h1', { className: 'ek-hero__title' }, tr.home.title),
        h('p', { className: 'ek-hero__subtitle' }, tr.home.subtitle),
        h(
          'form',
          {
            className: 'ek-prompt-box',
            onSubmit: function (e) {
              e.preventDefault();
              const clean = state.homeDraft.trim();
              if (!clean) return;
              state.homeDraft = '';
              state.currentView = 'chat';
              state.mobileTab = 'chat';
              processUserMessage(clean, false);
            },
          },
          [
            h('div', { className: 'ek-prompt-input-wrap' }, [
              inputEl,
              h(
                'button',
                {
                  id: 'ek-home-submit',
                  type: 'submit',
                  className: 'ek-btn ek-btn--primary ek-btn--lg',
                  disabled: !state.homeDraft.trim(),
                },
                tr.home.sendBtn
              ),
            ]),
            h('div', { className: 'ek-prompt-actions' }, [
              h(
                'button',
                {
                  type: 'button',
                  className:
                    'ek-voice-btn' +
                    (state.speechStatus === 'listening' && state.speechTarget === 'home'
                      ? ' ek-voice-btn--listening'
                      : ''),
                  onClick: function () {
                    if (state.speechStatus === 'listening') {
                      stopSpeech();
                      state.speechModalOpen = false;
                      render();
                    } else {
                      startSpeech('home');
                    }
                  },
                },
                [
                  svgEl(
                    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="2"/><path d="M5 11C5 14.87 8.13 18 12 18C15.87 18 19 14.87 19 11M12 18V21M9 21H15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
                  ),
                  h(
                    'span',
                    null,
                    state.speechStatus === 'listening' && state.speechTarget === 'home'
                      ? tr.home.voiceListening
                      : tr.home.voiceBtn
                  ),
                ]
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ek-btn ek-btn--soft',
                  onClick: function () {
                    state.currentView = 'chat';
                    state.mobileTab = 'chat';
                    processUserMessage('I need my university transcript for overseas studies', true);
                  },
                },
                tr.shortcuts.transcript.title + ' →'
              ),
            ]),
          ]
        ),
      ]),

      h('section', { 'aria-labelledby': 'shortcuts-heading' }, [
        h('h2', { id: 'shortcuts-heading', style: { fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' } }, tr.home.shortcutsHeading),
        h(
          'div',
          { className: 'ek-shortcuts-grid' },
          shortcuts.map(function (item) {
            return h(
              'button',
              {
                type: 'button',
                className: 'ek-shortcut-card',
                onClick: function () {
                  state.currentView = 'chat';
                  state.mobileTab = 'chat';
                  if (item.key === 'transcript') {
                    processUserMessage('I need my university transcript for overseas studies', true);
                  } else if (item.key === 'police') {
                    state.session = createFreshSession(state.lang);
                    processUserMessage('I need a police clearance certificate', false);
                  } else if (item.key === 'nic') {
                    state.session = createFreshSession(state.lang);
                    processUserMessage('I need to renew my National Identity Card (NIC)', false);
                  } else {
                    state.session = createFreshSession(state.lang);
                    processUserMessage('CEB electricity utility bill issue', false);
                  }
                },
              },
              [
                h('span', { className: 'ek-shortcut-card__icon', 'aria-hidden': 'true' }, item.icon),
                h('span', { className: 'ek-shortcut-card__title' }, tr.shortcuts[item.key].title),
                h('span', { className: 'ek-shortcut-card__desc' }, tr.shortcuts[item.key].desc),
              ]
            );
          })
        ),
      ]),

      h('section', { 'aria-labelledby': 'recent-heading' }, [
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-2)',
              marginBottom: 'var(--space-3)',
            },
          },
          [
            h('h2', { id: 'recent-heading', style: { margin: '0', fontSize: 'var(--text-lg)' } }, tr.home.recentHeading),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--ghost ek-btn--sm',
                onClick: function () {
                  state.currentView = 'requests';
                  render();
                },
              },
              tr.home.viewAllRequests + ' →'
            ),
          ]
        ),
        state.recentRequests.length === 0
          ? h('p', { style: { color: 'var(--color-slate)' } }, tr.home.emptyRequests)
          : h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' } },
              state.recentRequests.slice(0, 2).map(function (req) {
                return renderRequestCard(req, req.id === state.session.id);
              })
            ),
      ]),
    ]);
  }

  function renderDocumentWidget() {
    const tr = t();
    const doc = state.session.documentState;
    const fileInput = h('input', {
      type: 'file',
      accept: 'image/*,.pdf',
      className: 'sr-only',
      onChange: function (e) {
        const file = e.target.files && e.target.files[0];
        if (file) handleFileSelected(file);
        e.target.value = '';
      },
    });

    let previewEl = null;
    if (doc) {
      const isReadable = doc.status === 'readable';
      const isRetake = doc.status === 'retake';
      const badgeStatus = isReadable ? 'done' : 'attention';
      const badgeLabel = isReadable
        ? tr.documents.readableTitle
        : isRetake
          ? tr.documents.retakeTitle
          : tr.documents.errorTitle;
      const reason = isReadable
        ? tr.documents.readableReason
        : isRetake
          ? tr.documents.retakeReason
          : tr.documents.errorReason;

      previewEl = h('div', { className: 'ek-doc-preview' }, [
        doc.previewUrl
          ? h('img', {
              src: doc.previewUrl,
              alt: doc.fileName,
              className: 'ek-doc-thumb',
              style: isRetake ? { filter: 'blur(1.5px) brightness(0.8)' } : null,
            })
          : h(
              'div',
              {
                className: 'ek-doc-thumb',
                style: {
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 'var(--text-xs)',
                  fontWeight: '700',
                  color: isReadable ? 'var(--color-teal)' : 'var(--color-terracotta)',
                },
                'aria-hidden': 'true',
              },
              doc.status === 'error' ? '!' : 'DOC'
            ),
        h('div', { style: { minWidth: '0', flex: '1', display: 'flex', flexDirection: 'column', gap: '0.35rem' } }, [
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' } }, [
            h('strong', { style: { fontSize: 'var(--text-sm)', wordBreak: 'break-word' } }, doc.fileName),
            statusBadgeEl(badgeStatus, badgeLabel),
          ]),
          doc.fileSizeLabel &&
            h(
              'span',
              { style: { fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } },
              doc.fileSizeLabel + ' • Local preview only'
            ),
          h('p', { style: { margin: '0', fontSize: 'var(--text-xs)' } }, reason),
        ]),
      ]);
    }

    return h('div', { className: 'ek-doc-box' }, [
      h('div', null, [
        h('strong', { style: { fontSize: 'var(--text-sm)' } }, tr.documents.heading),
        h('p', { style: { margin: '0.2rem 0 0', fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } }, tr.documents.hint),
      ]),
      fileInput,
      previewEl,
      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' } }, [
        h(
          'button',
          {
            type: 'button',
            className: 'ek-btn ek-btn--secondary ek-btn--sm',
            onClick: function () {
              fileInput.click();
            },
          },
          doc ? tr.documents.replaceBtn : tr.documents.chooseFile
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'ek-btn ek-btn--soft ek-btn--sm',
            onClick: function () {
              handleTrySampleDoc('readable');
            },
          },
          tr.documents.tryClearSample
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'ek-btn ek-btn--ghost ek-btn--sm',
            onClick: function () {
              handleTrySampleDoc('retake');
            },
          },
          tr.documents.tryBlurrySample
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'ek-btn ek-btn--ghost ek-btn--sm',
            onClick: function () {
              handleTrySampleDoc('error');
            },
          },
          tr.documents.tryErrorSample
        ),
      ]),
      doc &&
        doc.status === 'readable' &&
        !doc.confirmed &&
        h('div', { style: { paddingTop: '0.25rem' } }, [
          h(
            'button',
            {
              type: 'button',
              className: 'ek-btn ek-btn--primary',
              onClick: handleContinueAfterDocument,
            },
            tr.documents.continueBtn + ' →'
          ),
        ]),
    ]);
  }

  function renderApprovalWidget() {
    const tr = t();
    const ap = state.session.approvalState;
    if (!ap) return null;

    return h('div', { className: 'ek-approval-card', role: 'region', 'aria-label': tr.approval.title }, [
      h('div', null, [
        statusBadgeEl(
          ap.approved ? 'done' : 'approval',
          ap.approved ? tr.approval.approvedNotice : tr.approval.badge
        ),
        h('h3', { style: { margin: '0.5rem 0 0.2rem', fontSize: 'var(--text-base)' } }, tr.approval.title),
        h('p', { style: { margin: '0', fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } }, tr.approval.subtitle),
      ]),
      h('div', { className: 'ek-approval-grid' }, [
        h('div', null, [
          h('div', { className: 'ek-approval-item__label' }, tr.approval.whatHappensLabel),
          h('div', { className: 'ek-approval-item__value' }, ap.whatHappens),
        ]),
        h('div', null, [
          h('div', { className: 'ek-approval-item__label' }, tr.approval.infoSentLabel),
          h('div', { className: 'ek-approval-item__value' }, ap.infoIncluded),
        ]),
        h('div', null, [
          h('div', { className: 'ek-approval-item__label' }, tr.approval.recipientLabel),
          h('div', { className: 'ek-approval-item__value' }, ap.recipient),
        ]),
        h('div', null, [
          h('div', { className: 'ek-approval-item__label' }, tr.approval.feeSlotLabel),
          h('div', { className: 'ek-approval-item__value' }, ap.feeAndSlot),
        ]),
      ]),
      !ap.approved &&
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' } }, [
          h(
            'button',
            {
              type: 'button',
              className: 'ek-btn ek-btn--primary ek-btn--lg',
              onClick: handleApproveSubmission,
            },
            tr.approval.approveBtn
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'ek-btn ek-btn--secondary ek-btn--lg',
              onClick: handleGoBackApproval,
            },
            tr.approval.goBackBtn
          ),
        ]),
    ]);
  }

  function renderWorkspaceView() {
    const tr = t();
    const doneCount = state.session.steps.filter(function (s) {
      return s.status === 'done';
    }).length;

    const composerFileInput = h('input', {
      type: 'file',
      accept: 'image/*,.pdf',
      className: 'sr-only',
      'aria-label': tr.chat.attach,
      onChange: function (e) {
        const file = e.target.files && e.target.files[0];
        if (file) handleFileSelected(file);
        e.target.value = '';
      },
    });

    const chatInput = h('input', {
      type: 'text',
      className: 'ek-composer__input',
      value: state.chatDraft,
      placeholder: tr.chat.placeholder,
      'aria-label': tr.chat.placeholder,
      disabled: state.isWorking,
      onInput: function (e) {
        state.chatDraft = e.target.value;
        const btn = document.getElementById('ek-chat-send');
        if (btn) btn.disabled = state.isWorking || !state.chatDraft.trim();
      },
    });
    chatInput.value = state.chatDraft;

    const messageNodes = state.session.messages.map(function (msg) {
      const isUser = msg.sender === 'user';
      const sourceOpen = Boolean(state.session.expandedSources[msg.id]);

      return h('div', { className: 'ek-msg ' + (isUser ? 'ek-msg--user' : 'ek-msg--assistant') }, [
        h('div', { className: 'ek-msg__meta' }, [
          h('span', null, isUser ? tr.chat.youLabel : tr.chat.assistantLabel),
          msg.time && h('span', { 'aria-hidden': 'true' }, '• ' + msg.time),
        ]),
        msg.text && h('div', { className: 'ek-msg__bubble' }, msg.text),
        msg.source &&
          h('div', { style: { width: '100%' } }, [
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--ghost ek-btn--sm',
                style: { paddingLeft: '0', color: 'var(--color-teal)' },
                'aria-expanded': sourceOpen ? 'true' : 'false',
                onClick: function () {
                  state.session.expandedSources[msg.id] = !sourceOpen;
                  render();
                },
              },
              (sourceOpen ? '▾ ' : '▸ ') + (sourceOpen ? tr.chat.hideSource : tr.chat.viewSource)
            ),
            sourceOpen &&
              h('div', { className: 'ek-msg__source-box' }, [
                h('div', { style: { fontWeight: '700', color: 'var(--color-teal)', marginBottom: '0.25rem' } }, tr.chat.sourceBadge),
                h('div', { style: { fontWeight: '600' } }, msg.source.title),
                h('div', { style: { color: 'var(--color-slate)', marginTop: '0.15rem' } }, msg.source.officeName + ' • ' + msg.source.code),
                h('p', { style: { margin: '0.4rem 0 0' } }, msg.source.summary),
                h('div', { style: { color: 'var(--color-slate)', marginTop: '0.35rem' } }, msg.source.updated),
              ]),
          ]),
        msg.widget === 'document_upload' && renderDocumentWidget(),
        msg.widget === 'approval_card' && renderApprovalWidget(),
        msg.widget === 'pass_ready' &&
          h('div', { style: { marginTop: 'var(--space-1)' } }, [
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--primary',
                onClick: function () {
                  state.selectedPassOverride = null;
                  state.currentView = 'pass';
                  render();
                },
              },
              tr.pass.title + ' →'
            ),
          ]),
      ]);
    });

    if (state.isWorking) {
      messageNodes.push(
        h('div', { className: 'ek-msg ek-msg--assistant', role: 'status', 'aria-live': 'polite' }, [
          h('div', { className: 'ek-msg__meta' }, tr.chat.assistantLabel),
          h(
            'div',
            {
              className: 'ek-msg__bubble',
              style: { display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: '240px' },
            },
            [
              h('div', { style: { display: 'flex', alignItems: 'center', gap: '0.55rem', fontWeight: '600' } }, [
                h('span', { className: 'ek-typing-dots', 'aria-hidden': 'true' }, [
                  h('span'),
                  h('span'),
                  h('span'),
                ]),
                h('span', null, tr.chat.workingLabel),
              ]),
              state.workingSteps.length > 0 &&
                h(
                  'ul',
                  {
                    style: {
                      margin: '0',
                      paddingLeft: '1.1rem',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--color-slate)',
                    },
                  },
                  state.workingSteps.map(function (ws) {
                    return h('li', null, ws);
                  })
                ),
            ]
          ),
        ])
      );
    }

    const messagesContainer = h('div', { id: 'ek-chat-scroll', className: 'ek-chat-messages', 'aria-live': 'polite' }, messageNodes);

    const chatSection = h('div', { className: state.mobileTab !== 'chat' ? 'ek-panel--hidden-mobile' : '' }, [
      h('section', { className: 'ek-chat-panel', 'aria-label': tr.chat.title }, [
        h('div', { className: 'ek-chat-panel__header' }, [
          h('div', null, [
            h('h2', { style: { margin: '0', fontSize: 'var(--text-base)' } }, tr.chat.title),
            h('p', { style: { margin: '0', fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } }, tr.chat.subtitle),
          ]),
          h(
            'span',
            {
              style: {
                fontSize: 'var(--text-xs)',
                fontWeight: '600',
                color: 'var(--color-teal)',
                backgroundColor: 'var(--color-teal-soft)',
                padding: '0.25rem 0.65rem',
                borderRadius: 'var(--radius-full)',
              },
            },
            'Demo'
          ),
        ]),
        messagesContainer,
        state.session.quickReplies &&
          state.session.quickReplies.length > 0 &&
          h(
            'div',
            { className: 'ek-quick-replies', role: 'group', 'aria-label': 'Quick reply options' },
            state.session.quickReplies.map(function (opt) {
              return h(
                'button',
                {
                  type: 'button',
                  className: 'ek-chip',
                  disabled: state.isWorking,
                  onClick: function () {
                    processUserMessage(opt, false);
                  },
                },
                opt
              );
            })
          ),
        h(
          'form',
          {
            className: 'ek-composer',
            onSubmit: function (e) {
              e.preventDefault();
              const clean = state.chatDraft.trim();
              if (!clean || state.isWorking) return;
              state.chatDraft = '';
              processUserMessage(clean, false);
            },
          },
          [
            composerFileInput,
            h('div', { className: 'ek-composer__row' }, [
              h(
                'button',
                {
                  type: 'button',
                  className: 'ek-icon-btn',
                  title: tr.chat.attach,
                  'aria-label': tr.chat.attach,
                  disabled: state.isWorking,
                  onClick: function () {
                    composerFileInput.click();
                  },
                },
                [
                  svgEl(
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21.44 11.05L12.25 20.24C10.14 22.35 6.72 22.35 4.61 20.24C2.5 18.13 2.5 14.71 4.61 12.6L13.8 3.41C15.21 2 17.5 2 18.91 3.41C20.32 4.82 20.32 7.11 18.91 8.52L9.72 17.71C9.01 18.42 7.87 18.42 7.16 17.71C6.45 17 6.45 15.86 7.16 15.15L15.64 6.67" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
                  ),
                ]
              ),
              h(
                'button',
                {
                  type: 'button',
                  className:
                    'ek-icon-btn' +
                    (state.speechStatus === 'listening' && state.speechTarget === 'chat'
                      ? ' ek-voice-btn--listening'
                      : ''),
                  title: tr.chat.voice,
                  'aria-label': tr.chat.voice,
                  disabled: state.isWorking,
                  onClick: function () {
                    if (state.speechStatus === 'listening') {
                      stopSpeech();
                      state.speechModalOpen = false;
                      render();
                    } else {
                      startSpeech('chat');
                    }
                  },
                },
                [
                  svgEl(
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" stroke-width="1.8"/><path d="M5 11C5 14.87 8.13 18 12 18C15.87 18 19 14.87 19 11M12 18V21M9 21H15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
                  ),
                ]
              ),
              chatInput,
              h(
                'button',
                {
                  id: 'ek-chat-send',
                  type: 'submit',
                  className: 'ek-btn ek-btn--primary',
                  disabled: state.isWorking || !state.chatDraft.trim(),
                },
                tr.chat.send
              ),
            ]),
          ]
        ),
      ]),
    ]);

    const progressSection = h('div', { className: state.mobileTab !== 'progress' ? 'ek-panel--hidden-mobile' : '' }, [
      h('aside', { className: 'ek-card ek-progress-card', 'aria-label': tr.progress.heading }, [
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 'var(--space-2)',
              marginBottom: '0.25rem',
            },
          },
          [
            h('h2', { style: { margin: '0', fontSize: 'var(--text-base)' } }, tr.progress.heading),
            h('span', { style: { fontSize: 'var(--text-xs)', fontWeight: '700', color: 'var(--color-teal)' } }, doneCount + '/' + state.session.steps.length),
          ]
        ),
        h('p', { style: { fontSize: 'var(--text-xs)', color: 'var(--color-slate)', marginBottom: 'var(--space-4)' } }, tr.progress.subheading),
        h(
          'ol',
          { className: 'ek-progress-list' },
          state.session.steps.map(function (step, index) {
            const stepCopy = tr.progress.steps[step.key];
            const isHighlighted =
              step.status === 'in_progress' || step.status === 'approval' || step.status === 'attention';
            const isExpanded = Boolean(state.session.expandedSteps[step.key]);

            return h('li', { className: 'ek-step' + (isHighlighted ? ' ek-step--active' : '') }, [
              h(
                'button',
                {
                  type: 'button',
                  className: 'ek-step__trigger',
                  'aria-expanded': isExpanded ? 'true' : 'false',
                  onClick: function () {
                    state.session.expandedSteps[step.key] = !isExpanded;
                    render();
                  },
                },
                [
                  h('span', { className: 'ek-step__left' }, [
                    h(
                      'span',
                      { className: 'ek-step__num ek-step__num--' + step.status, 'aria-hidden': 'true' },
                      step.status === 'done' ? '✓' : String(index + 1)
                    ),
                    h('span', { className: 'ek-step__title' }, stepCopy.title),
                  ]),
                  statusBadgeEl(step.status, tr.progress.statuses[step.status] || tr.progress.statuses.pending),
                ]
              ),
              isExpanded && h('div', { className: 'ek-step__details' }, stepCopy.detail),
            ]);
          })
        ),
      ]),
    ]);

    return h('div', { className: 'ek-workspace' }, [
      h('div', { className: 'ek-workspace__topbar' }, [
        h('div', null, [
          h('h1', { style: { margin: '0', fontSize: 'var(--text-xl)' } }, getActiveTitleText()),
          h('p', { style: { margin: '0', fontSize: 'var(--text-xs)', color: 'var(--color-slate)' } }, state.session.office),
        ]),
        h('div', { className: 'ek-mobile-switcher', role: 'tablist', 'aria-label': 'Chat and Progress' }, [
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              className: 'ek-mobile-switcher__btn',
              'aria-selected': state.mobileTab === 'chat' ? 'true' : 'false',
              onClick: function () {
                state.mobileTab = 'chat';
                render();
              },
            },
            tr.nav.chatTab
          ),
          h(
            'button',
            {
              type: 'button',
              role: 'tab',
              className: 'ek-mobile-switcher__btn',
              'aria-selected': state.mobileTab === 'progress' ? 'true' : 'false',
              onClick: function () {
                state.mobileTab = 'progress';
                render();
              },
            },
            tr.nav.progressTab + ' (' + doneCount + '/' + state.session.steps.length + ')'
          ),
        ]),
      ]),
      h('div', { className: 'ek-workspace__grid' }, [chatSection, progressSection]),
    ]);
  }

  function renderPassView() {
    const tr = t();
    const passData = state.selectedPassOverride || state.session.passData;

    if (!passData) {
      return h('div', { className: 'ek-pass-wrap' }, [
        h('div', { className: 'ek-card', style: { padding: 'var(--space-8)', textAlign: 'center' } }, [
          h(
            'div',
            {
              style: {
                width: '52px',
                height: '52px',
                margin: '0 auto var(--space-4)',
                borderRadius: '14px',
                backgroundColor: 'var(--color-teal-soft)',
                color: 'var(--color-teal)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '1.4rem',
              },
              'aria-hidden': 'true',
            },
            '✓'
          ),
          h('h2', { style: { marginBottom: 'var(--space-2)' } }, tr.pass.emptyTitle),
          h('p', { style: { color: 'var(--color-slate)', maxWidth: '46ch', margin: '0 auto var(--space-5)' } }, tr.pass.emptyBody),
          h('div', { style: { display: 'flex', justifyContent: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' } }, [
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--primary',
                onClick: function () {
                  state.currentView = 'chat';
                  render();
                },
              },
              tr.pass.goToChat
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--soft',
                onClick: function () {
                  state.currentView = 'chat';
                  state.mobileTab = 'chat';
                  processUserMessage('I need my university transcript for overseas studies', true);
                },
              },
              tr.pass.startDemo
            ),
          ]),
        ]),
      ]);
    }

    return h('div', { className: 'ek-pass-wrap' }, [
      h('div', { className: 'ek-pass' }, [
        h('div', { className: 'ek-pass__banner' }, [
          h('div', null, [
            h('div', { style: { fontSize: 'var(--text-xs)', opacity: '0.9', fontWeight: '600' } }, 'EkaPaara • ' + tr.pass.subtitle),
            h('h1', { style: { margin: '0.25rem 0 0', fontSize: 'var(--text-2xl)' } }, tr.pass.title),
          ]),
          h(
            'div',
            {
              style: {
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.28)',
                borderRadius: 'var(--radius-md)',
                padding: '0.55rem 0.9rem',
              },
            },
            [
              h('div', { style: { fontSize: 'var(--text-xs)', opacity: '0.88' } }, tr.pass.referenceLabel),
              h('div', { style: { fontFamily: 'var(--font-mono)', fontSize: 'var(--text-lg)', fontWeight: '700' } }, passData.referenceNumber),
            ]
          ),
        ]),
        h('div', { className: 'ek-pass__body' }, [
          h('div', { className: 'ek-pass__hero-row' }, [
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' } }, [
              h('div', null, [
                h('div', { className: 'ek-approval-item__label' }, tr.pass.officeLabel),
                h('div', { style: { fontWeight: '700', fontSize: 'var(--text-base)', marginTop: '0.2rem' } }, passData.officeName),
                h('div', { style: { fontSize: 'var(--text-sm)', color: 'var(--color-slate)' } }, passData.officeAddress),
              ]),
              h(
                'div',
                {
                  style: {
                    padding: 'var(--space-3) var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--color-teal-soft)',
                    border: '1px solid var(--color-teal-border)',
                  },
                },
                [
                  h('div', { className: 'ek-approval-item__label', style: { color: 'var(--color-teal)' } }, tr.pass.appointmentLabel),
                  h('div', { style: { fontWeight: '700', fontSize: 'var(--text-lg)' } }, passData.appointmentDate),
                  h('div', { style: { fontSize: 'var(--text-sm)', fontWeight: '600', color: 'var(--color-teal)' } }, passData.appointmentTime),
                ]
              ),
            ]),
            h('div', { className: 'ek-pass__qr-box' }, [
              renderDecorativeQr(passData.referenceNumber),
              h('div', { style: { fontSize: '0.72rem', fontWeight: '700', color: 'var(--color-slate)' } }, tr.pass.qrLabel),
              h('div', { style: { fontSize: '0.72rem' } }, tr.pass.qrNote),
            ]),
          ]),

          h('div', null, [
            h('h2', { style: { fontSize: 'var(--text-base)', marginBottom: 'var(--space-3)' } }, tr.pass.checklistHeading),
            h(
              'ul',
              { className: 'ek-pass__checklist' },
              passData.checklist.map(function (item, idx) {
                const key = passData.referenceNumber + '-' + idx;
                const isChecked = Boolean(state.checkedPassItems[key]);
                return h('li', { className: 'ek-pass__check-item' }, [
                  h('input', {
                    id: 'pass-check-' + idx,
                    type: 'checkbox',
                    checked: isChecked,
                    onChange: function () {
                      state.checkedPassItems[key] = !isChecked;
                      render();
                    },
                  }),
                  h(
                    'label',
                    {
                      for: 'pass-check-' + idx,
                      style: {
                        fontSize: 'var(--text-sm)',
                        textDecoration: isChecked ? 'line-through' : 'none',
                        color: isChecked ? 'var(--color-slate)' : 'var(--color-charcoal)',
                        cursor: 'pointer',
                      },
                    },
                    item
                  ),
                ]);
              })
            ),
          ]),

          h(
            'div',
            {
              style: {
                padding: 'var(--space-4)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-saffron-soft)',
                border: '1px solid var(--color-saffron-border)',
              },
            },
            [
              h('div', { style: { fontWeight: '700', fontSize: 'var(--text-sm)', color: 'var(--color-saffron-text)' } }, tr.pass.instructionsHeading),
              h('p', { style: { margin: '0.35rem 0', fontSize: 'var(--text-sm)' } }, passData.instructions),
              h('div', { style: { fontSize: 'var(--text-xs)', fontWeight: '600', color: 'var(--color-saffron-text)' } }, passData.feeNote),
            ]
          ),

          state.passSavedToast &&
            h(
              'div',
              {
                role: 'status',
                style: {
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-green-soft)',
                  border: '1px solid var(--color-green-border)',
                  color: 'var(--color-green)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: '600',
                },
              },
              '✓ ' + tr.pass.savedToast
            ),

          h('div', { className: 'no-print', style: { display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' } }, [
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--primary',
                onClick: function () {
                  downloadPassHtml(passData);
                },
              },
              tr.pass.savePass
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--secondary',
                onClick: function () {
                  window.print();
                },
              },
              tr.pass.printPass
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--ghost',
                onClick: function () {
                  state.selectedPassOverride = null;
                  state.currentView = 'chat';
                  render();
                },
              },
              '← ' + tr.pass.backToRequest
            ),
          ]),
        ]),
      ]),
    ]);
  }

  function renderRequestsView() {
    const tr = t();
    const activeBadge = getActiveStatusBadge();

    const activeCard = renderRequestCard(
      {
        id: state.session.id,
        title: state.session.title,
        office: state.session.office,
        updatedLabel: 'Active now',
        statusBadge: activeBadge,
        hasPass: Boolean(state.session.passData),
        passData: state.session.passData,
      },
      true
    );

    const others = state.recentRequests
      .filter(function (r) {
        return r.id !== state.session.id;
      })
      .map(function (r) {
        return renderRequestCard(r, false);
      });

    return h('div', { className: 'ek-requests-wrap' }, [
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
            flexWrap: 'wrap',
          },
        },
        [
          h('div', null, [
            h('h1', { style: { margin: '0', fontSize: 'var(--text-xl)' } }, tr.requests.heading),
            h('p', { style: { margin: '0.2rem 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-slate)' } }, tr.requests.subheading),
          ]),
          h(
            'button',
            {
              type: 'button',
              className: 'ek-btn ek-btn--primary',
              onClick: function () {
                resetSession('home');
              },
            },
            '+ ' + tr.requests.startNewBtn
          ),
        ]
      ),
      activeCard,
    ].concat(others));
  }

  function renderSpeechModal() {
    if (!state.speechModalOpen) return null;
    const tr = t();

    return h(
      'div',
      {
        className: 'ek-modal-backdrop',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'ek-modal-title',
        onClick: function (e) {
          if (e.target === e.currentTarget) {
            stopSpeech();
            state.speechModalOpen = false;
            render();
          }
        },
      },
      [
        h('div', { className: 'ek-modal' }, [
          h('div', { className: 'ek-modal__header' }, [
            h('h2', { id: 'ek-modal-title', className: 'ek-modal__title' }, tr.speech.modalTitle),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--ghost ek-btn--sm',
                'aria-label': tr.speech.closeBtn,
                onClick: function () {
                  stopSpeech();
                  state.speechModalOpen = false;
                  render();
                },
              },
              '✕'
            ),
          ]),
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' } }, [
            state.speechStatus === 'listening'
              ? h(
                  'div',
                  {
                    style: {
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--color-teal-soft)',
                      border: '1px solid var(--color-teal-border)',
                      color: 'var(--color-teal)',
                      fontWeight: '600',
                    },
                  },
                  tr.speech.listening
                )
              : h(
                  'div',
                  {
                    style: {
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--color-saffron-soft)',
                      border: '1px solid var(--color-saffron-border)',
                      color: 'var(--color-saffron-text)',
                      fontSize: 'var(--text-sm)',
                    },
                  },
                  state.speechStatus === 'denied' ? tr.speech.denied : tr.speech.unsupported
                ),
            h('div', null, [
              h('p', { style: { fontSize: 'var(--text-xs)', fontWeight: '700', color: 'var(--color-slate)' } }, tr.speech.sampleHeading),
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' } },
                tr.speech.samples.map(function (phrase) {
                  return h(
                    'button',
                    {
                      type: 'button',
                      className: 'ek-btn ek-btn--secondary',
                      style: { justifyContent: 'flex-start', textAlign: 'left' },
                      onClick: function () {
                        stopSpeech();
                        state.speechModalOpen = false;
                        if (state.speechTarget === 'home') {
                          state.homeDraft = phrase;
                        } else {
                          processUserMessage(phrase, false);
                        }
                        render();
                      },
                    },
                    '“' + phrase + '”'
                  );
                })
              ),
            ]),
            h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' } }, [
              state.speechStatus === 'listening' &&
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ek-btn ek-btn--danger-outline',
                    onClick: function () {
                      stopSpeech();
                      render();
                    },
                  },
                  tr.speech.stopBtn
                ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ek-btn ek-btn--ghost',
                  onClick: function () {
                    stopSpeech();
                    state.speechModalOpen = false;
                    render();
                  },
                },
                tr.speech.closeBtn
              ),
            ]),
          ]),
        ]),
      ]
    );
  }

  function render() {
    const root = document.getElementById('app');
    if (!root) return;

    const tr = t();
    const activeBadge = getActiveStatusBadge();
    const navItems = [
      { id: 'home', label: tr.nav.home },
      { id: 'chat', label: tr.nav.chat },
      { id: 'pass', label: tr.nav.pass },
      { id: 'requests', label: tr.nav.requests },
    ];

    let mainViewEl;
    if (state.currentView === 'home') mainViewEl = renderHomeView();
    else if (state.currentView === 'chat') mainViewEl = renderWorkspaceView();
    else if (state.currentView === 'pass') mainViewEl = renderPassView();
    else mainViewEl = renderRequestsView();

    const appEl = h('div', { className: 'ek-app' }, [
      h('div', { className: 'ek-proto-banner no-print', role: 'note' }, [
        h('span', { 'aria-hidden': 'true' }, 'ⓘ'),
        h('span', null, tr.prototypeBanner),
      ]),

      h('header', { className: 'ek-header no-print' }, [
        h('div', { className: 'ek-accent-bar', 'aria-hidden': 'true' }),
        h('div', { className: 'ek-header__inner' }, [
          h(
            'button',
            {
              type: 'button',
              className: 'ek-brand',
              'aria-label': 'EkaPaara Home',
              onClick: function () {
                state.selectedPassOverride = null;
                state.currentView = 'home';
                render();
              },
            },
            [
              h('span', { className: 'ek-brand__mark', 'aria-hidden': 'true' }, [
                svgEl(
                  '<svg width="24" height="24" viewBox="0 0 64 64" fill="none"><path d="M16 33.5C16 24.4 23.4 17 32.5 17H46C47.1 17 48 17.9 48 19V25.5C48 26.6 47.1 27.5 46 27.5H32.5C29.19 27.5 26.5 30.19 26.5 33.5C26.5 36.81 29.19 39.5 32.5 39.5H39.5L47 46C47.8 46.7 47.3 48 46.2 48H32.5C23.4 48 16 41.6 16 33.5Z" fill="#FAF8F2"/><circle cx="44" cy="22.5" r="4.5" fill="#E5A52E"/></svg>'
                ),
              ]),
              h('span', null, [
                h('span', { className: 'ek-brand__name' }, 'EkaPaara'),
                h('span', { className: 'ek-brand__tag' }, tr.brandTagline),
              ]),
            ]
          ),
          h('div', { className: 'ek-header__controls' }, [
            h(
              'div',
              { className: 'ek-lang', role: 'group', 'aria-label': 'Language selection' },
              D.LANGUAGES.map(function (item) {
                return h(
                  'button',
                  {
                    type: 'button',
                    className: 'ek-lang__btn',
                    'aria-pressed': state.lang === item.code ? 'true' : 'false',
                    onClick: function () {
                      state.lang = item.code;
                      document.documentElement.lang = item.code;
                      render();
                    },
                  },
                  item.label
                );
              })
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ek-btn ek-btn--soft ek-btn--sm',
                onClick: function () {
                  resetSession('home');
                },
              },
              '+ ' + tr.nav.startNew
            ),
          ]),
        ]),
      ]),

      h('div', { className: 'ek-shell' }, [
        h('aside', { className: 'ek-sidebar no-print', 'aria-label': 'Primary navigation' }, [
          h(
            'nav',
            { className: 'ek-sidebar__nav' },
            navItems.map(function (item) {
              return h(
                'button',
                {
                  type: 'button',
                  className: 'ek-sidebar__btn',
                  'aria-current': state.currentView === item.id ? 'page' : undefined,
                  onClick: function () {
                    if (item.id !== 'pass') state.selectedPassOverride = null;
                    state.currentView = item.id;
                    render();
                  },
                },
                [
                  navIconEl(item.id),
                  h('span', null, item.label),
                  item.id === 'pass' &&
                    state.session.passData &&
                    h('span', {
                      style: {
                        marginLeft: 'auto',
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-green)',
                      },
                      'aria-label': 'Pass ready',
                    }),
                ]
              );
            })
          ),
          h(
            'div',
            {
              className: 'ek-card',
              style: {
                padding: 'var(--space-4)',
                marginTop: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                backgroundColor: '#FCFBF7',
              },
            },
            [
              h('span', { style: { fontSize: 'var(--text-xs)', color: 'var(--color-slate)', fontWeight: '600' } }, tr.requests.activeBadge),
              h('strong', { style: { fontSize: 'var(--text-sm)' } }, getActiveTitleText()),
              h('div', null, [
                statusBadgeEl(activeBadge, tr.progress.statuses[activeBadge] || tr.progress.statuses.in_progress),
              ]),
            ]
          ),
        ]),

        h('main', { className: 'ek-main' }, [mainViewEl]),
      ]),

      h(
        'nav',
        { className: 'ek-mobile-nav no-print', 'aria-label': 'Mobile navigation' },
        navItems.map(function (item) {
          return h(
            'button',
            {
              type: 'button',
              className: 'ek-mobile-nav__btn',
              'aria-current': state.currentView === item.id ? 'page' : undefined,
              onClick: function () {
                if (item.id !== 'pass') state.selectedPassOverride = null;
                state.currentView = item.id;
                render();
              },
            },
            [navIconEl(item.id), h('span', null, item.label)]
          );
        })
      ),

      renderSpeechModal(),
    ]);

    root.replaceChildren(appEl);

    const chatScroll = document.getElementById('ek-chat-scroll');
    if (chatScroll) {
      chatScroll.scrollTop = chatScroll.scrollHeight;
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.speechModalOpen) {
      stopSpeech();
      state.speechModalOpen = false;
      render();
    }
  });

  document.addEventListener('DOMContentLoaded', render);
})();
