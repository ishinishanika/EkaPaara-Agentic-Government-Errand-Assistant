(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Eka: the OnePath robot. One SVG, nine moods, all expressed through the eyes + mouth.
  //   idle · happy · wink · surprised · sleepy · thinking · working · sad
  // - Base mood follows what the app is doing (sync()); clicks play a short reaction on top.
  // - Eyes follow the pointer. Everything is CSS-driven, so reduced-motion users get static faces.
  // - The floating chat talks to the real backend agent (POST /api/cases/{id}/chat).
  // ---------------------------------------------------------------------------

  var REACTIONS = ['thinking', 'happy', 'wink', 'surprised'];
  var robots = new Set();
  var baseMood = 'idle';
  var reactTimer = null;
  var sleepTimer = null;
  var reactIndex = 0;
  var chat = null; // chat UI state, created lazily

  var STR = {
    en: {
      hello: "Hi, I'm Helper Bot! Tell me what errand you need and I'll get it done in one trip.",
      title: 'Helper Bot',
      sub: 'Your one-trip helper',
      ph: 'Type here, e.g. I need a transcript',
      send: 'Send',
      attach: 'Attach a photo',
      chips: ['University transcript', 'Police clearance', 'How long does police clearance take?'],
      yes: 'Yes, approve',
      no: 'No, change',
      offline: "I can't reach my brain right now. Start the backend on port 8000 and try again.",
      close: 'Close chat',
      open: 'Chat with Helper Bot',
      tip: 'Hi! Tap me',
      working: 'Helper Bot is thinking',
      offApprove: 'Good news: an officer approved your request.',
      offReject: 'An officer could not approve your request.',
      offInfo: 'An officer needs a little more from you:',
      officer: 'Officer',
      tabEka: 'Helper Bot', tabOff: 'Officer', offEmpty: 'No messages yet. Start a request with Helper Bot. If anything is wrong with your documents, an officer can tell you here straight away.', offPh: 'Reply to the officer', offSend: 'Send', offYou: 'You', docIssue: 'Problem with your document', uploadAgain: 'Upload again', newMsg: 'New message from an officer', offFail: "Couldn't send that. Please try again.", offHint: 'Messages from an officer about your request',
    },
    si: {
      hello: 'හායි, මම Helper Bot! ඔබට අවශ්‍ය කාර්යය කියන්න, මම එක ගමනකින් සූදානම් කරමි.',
      title: 'Helper Bot',
      sub: 'ඔබේ එක-ගමන් සහායක',
      ph: 'මෙහි ලියන්න, උදා: transcript එකක් ඕන',
      send: 'යවන්න',
      attach: 'ඡායාරූපයක් අමුණන්න',
      chips: ['ශ්‍රේණි පත්‍රිකාව', 'පොලිස් නිෂ්කාශනය', 'පොලිස් නිෂ්කාශනයට කොපමණ කාලයක්ද?'],
      yes: 'ඔව්, අනුමත කරමි',
      no: 'නැහැ, වෙනස් කරන්න',
      offline: 'මට දැන් සම්බන්ධ විය නොහැක. backend එක port 8000 හි ධාවනය කර නැවත උත්සාහ කරන්න.',
      close: 'සංවාදය වසන්න',
      open: 'Helper Bot සමඟ කතා කරන්න',
      tip: 'හායි! මාව ඔබන්න',
      working: 'Helper Bot සිතමින් සිටී',
      offApprove: 'සුභ ආරංචියක්: නිලධාරියෙකු ඔබේ ඉල්ලීම අනුමත කළා.',
      offReject: 'නිලධාරියෙකුට ඔබේ ඉල්ලීම අනුමත කළ නොහැකි විය.',
      offInfo: 'නිලධාරියෙකුට ඔබෙන් තවත් යමක් අවශ්‍යයි:',
      officer: 'නිලධාරියා',
      tabEka: 'Helper Bot', tabOff: 'නිලධාරියා', offEmpty: 'තවම පණිවිඩ නැත. Helper Bot සමඟ ඉල්ලීමක් අරඹන්න. ඔබේ ලේඛනවල යමක් වැරදි නම් නිලධාරියෙකු මෙහිදී වහාම දන්වයි.', offPh: 'නිලධාරියාට පිළිතුරු දෙන්න', offSend: 'යවන්න', offYou: 'ඔබ', docIssue: 'ඔබේ ලේඛනයේ ගැටලුවක්', uploadAgain: 'නැවත උඩුගත කරන්න', newMsg: 'නිලධාරියෙකුගෙන් නව පණිවිඩයක්', offFail: 'යැවිය නොහැකි විය. නැවත උත්සාහ කරන්න.', offHint: 'ඔබේ ඉල්ලීම ගැන නිලධාරියෙකුගේ පණිවිඩ',
    },
    ta: {
      hello: 'வணக்கம், நான் Helper Bot! உங்களுக்கு என்ன வேலை வேண்டும் என்று சொல்லுங்கள், ஒரே பயணத்தில் முடித்துத் தருகிறேன்.',
      title: 'Helper Bot',
      sub: 'உங்கள் ஒரே-பயண உதவியாளர்',
      ph: 'இங்கே தட்டச்சு செய்யுங்கள்',
      send: 'அனுப்பு',
      attach: 'புகைப்படம் இணை',
      chips: ['மதிப்பெண் பட்டியல்', 'காவல்துறை அனுமதி', 'காவல்துறை அனுமதிக்கு எவ்வளவு நேரம்?'],
      yes: 'ஆம், ஒப்புக்கொள்கிறேன்',
      no: 'இல்லை, மாற்று',
      offline: 'இப்போது இணைக்க முடியவில்லை. backend ஐ port 8000 இல் தொடங்கி மீண்டும் முயலுங்கள்.',
      close: 'அரட்டையை மூடு',
      open: 'Helper Bot உடன் பேசு',
      tip: 'வணக்கம்! என்னைத் தட்டுங்கள்',
      working: 'Helper Bot யோசிக்கிறது',
      offApprove: 'நல்ல செய்தி: அதிகாரி உங்கள் கோரிக்கையை அங்கீகரித்தார்.',
      offReject: 'அதிகாரியால் உங்கள் கோரிக்கையை அங்கீகரிக்க இயலவில்லை.',
      offInfo: 'அதிகாரிக்கு உங்களிடமிருந்து மேலும் தகவல் தேவை:',
      officer: 'அதிகாரி',
      tabEka: 'Helper Bot', tabOff: 'அதிகாரி', offEmpty: 'இன்னும் செய்திகள் இல்லை. Helper Bot உடன் கோரிக்கையைத் தொடங்குங்கள். உங்கள் ஆவணங்களில் ஏதேனும் தவறு இருந்தால் அதிகாரி இங்கே உடனே தெரிவிப்பார்.', offPh: 'அதிகாரிக்குப் பதிலளிக்கவும்', offSend: 'அனுப்பு', offYou: 'நீங்கள்', docIssue: 'உங்கள் ஆவணத்தில் சிக்கல்', uploadAgain: 'மீண்டும் பதிவேற்று', newMsg: 'அதிகாரியிடமிருந்து புதிய செய்தி', offFail: 'அனுப்ப முடியவில்லை. மீண்டும் முயலுங்கள்.', offHint: 'உங்கள் கோரிக்கை குறித்த அதிகாரியின் செய்திகள்',
    },
  };

  function lang() {
    var l = (document.documentElement.lang || 'en').slice(0, 2);
    return STR[l] ? l : 'en';
  }
  function S() { return STR[lang()]; }

  // ---- the robot ------------------------------------------------------------
  function eyeSet(side) {
    // Every eye holds every possible shape; CSS shows the ones for the current mood.
    return (
      '<g class="eka-eye eka-eye--' + side + '"><g class="eka-blink">' +
      '<g class="m-idle"><rect x="-7.5" y="-9.5" width="15" height="19" rx="7.5" class="glow"/><rect x="-7.5" y="-9.5" width="15" height="7" rx="3.5" class="shine"/><circle cx="-2.6" cy="-3.6" r="2.1" fill="#fff"/></g>' +
      '<g class="m-happy"><path d="M-9 4 Q0 -9 9 4" class="stroke"/></g>' +
      '<g class="m-surprised"><circle r="11" class="glow"/><circle r="4.6" fill="#041f1e"/><circle cx="-1.6" cy="-1.8" r="1.5" fill="#fff"/></g>' +
      '<g class="m-sleepy"><path d="M-9 2 H9" class="stroke"/></g>' +
      // thinking: eyes glance up and to the side; one brow lifts, the other eye narrows
      '<g class="m-think"><ellipse class="glow think-eye" rx="7" ry="8.5"/><circle class="pupil" cx="3" cy="-4" r="3.2" fill="#041f1e"/><path class="brow" d="M-8 -14 Q0 -19 8 -14"/></g>' +
      '<g class="m-work"><rect x="-10" y="-2.4" width="20" height="4.8" rx="2.4" class="glow scan"/></g>' +
      '<g class="m-sad"><path d="M-7 -7 L7 7 M7 -7 L-7 7" class="stroke sad"/></g>' +
      '</g></g>'
    );
  }

  function robotSvg() {
    var ink = '#073B3A';
    return (
      '<svg class="eka-robot" viewBox="0 0 160 196" role="img" aria-label="Helper Bot the robot" data-mood="idle">' +
      '<defs>' +
      '<linearGradient id="ekaHead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe6e3"/></linearGradient>' +
      '<linearGradient id="ekaBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14a99c"/><stop offset="1" stop-color="#0a6f66"/></linearGradient>' +
      '<linearGradient id="ekaVisor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d3836"/><stop offset="1" stop-color="#03100f"/></linearGradient>' +
      '<clipPath id="ekaVisorClip"><rect x="36" y="48" width="88" height="56" rx="24"/></clipPath>' +
      '</defs>' +
      // thruster glow: the robot hovers, no legs
      '<ellipse class="eka-thrust" cx="80" cy="186" rx="24" ry="5"/>' +
      '<g class="eka-float">' +
      // antenna with signal rings
      '<line x1="80" y1="24" x2="80" y2="36" stroke="' + ink + '" stroke-width="4" stroke-linecap="round"/>' +
      '<g class="eka-signal"><path d="M66 12 Q60 17 66 22"/><path d="M94 12 Q100 17 94 22"/><path d="M59 8 Q50 17 59 26"/><path d="M101 8 Q110 17 101 26"/></g>' +
      '<circle class="eka-orbit" cx="80" cy="16" r="13"/>' +
      '<circle class="eka-bulb" cx="80" cy="16" r="7.5" fill="#FFB627" stroke="' + ink + '" stroke-width="4"/>' +
      // arms: capsule + hand
      '<g class="eka-arm eka-arm--l"><rect x="22" y="126" width="16" height="34" rx="8" fill="url(#ekaBody)" stroke="' + ink + '" stroke-width="4"/><circle cx="30" cy="164" r="8" fill="#FFB627" stroke="' + ink + '" stroke-width="4"/></g>' +
      '<g class="eka-arm eka-arm--r"><rect x="122" y="126" width="16" height="34" rx="8" fill="url(#ekaBody)" stroke="' + ink + '" stroke-width="4"/><circle cx="130" cy="164" r="8" fill="#FFB627" stroke="' + ink + '" stroke-width="4"/></g>' +
      // torso + chest HUD
      '<rect x="68" y="112" width="24" height="12" rx="4" fill="#a9d3ce" stroke="' + ink + '" stroke-width="4"/>' +
      '<path d="M44 150 Q44 120 80 120 Q116 120 116 150 Q116 176 80 176 Q44 176 44 150Z" fill="url(#ekaBody)" stroke="' + ink + '" stroke-width="4"/>' +
      '<rect x="60" y="134" width="40" height="26" rx="9" fill="#031a19"/>' +
      '<g class="eka-bars"><rect x="66" y="142" width="4" height="10" rx="2"/><rect x="73" y="142" width="4" height="10" rx="2"/><rect x="80" y="142" width="4" height="10" rx="2"/><rect x="87" y="142" width="4" height="10" rx="2"/></g>' +
      '<circle class="eka-led" cx="95" cy="138.5" r="1.8"/>' +
      // head
      '<rect x="12" y="62" width="14" height="32" rx="7" fill="url(#ekaBody)" stroke="' + ink + '" stroke-width="4"/>' +
      '<rect x="134" y="62" width="14" height="32" rx="7" fill="url(#ekaBody)" stroke="' + ink + '" stroke-width="4"/>' +
      '<circle class="eka-led eka-led--ear" cx="19" cy="78" r="2.2"/><circle class="eka-led eka-led--ear" cx="141" cy="78" r="2.2"/>' +
      '<rect x="24" y="36" width="112" height="82" rx="36" fill="url(#ekaHead)" stroke="' + ink + '" stroke-width="4"/>' +
      // visor with a moving scan line and sheen
      '<rect x="36" y="48" width="88" height="56" rx="24" fill="url(#ekaVisor)"/>' +
      '<g clip-path="url(#ekaVisorClip)"><rect class="eka-scanline" x="30" y="48" width="100" height="6"/>' +
      '<path d="M44 56 Q64 50 84 52" stroke="#fff" stroke-opacity=".18" stroke-width="5" stroke-linecap="round" fill="none"/></g>' +
      '<g class="eka-eyes">' +
      '<g transform="translate(62 76)">' + eyeSet('l') + '</g>' +
      '<g transform="translate(98 76)">' + eyeSet('r') + '</g>' +
      '</g>' +
      '<ellipse cx="50" cy="94" rx="5" ry="3" fill="#FFB627" opacity=".55"/><ellipse cx="110" cy="94" rx="5" ry="3" fill="#FFB627" opacity=".55"/>' +
      // mouth
      '<g class="eka-mouth" transform="translate(80 94)">' +
      '<path class="mo-idle" d="M-7 -1 Q0 6 7 -1"/>' +
      '<path class="mo-happy" d="M-9 -2 Q0 11 9 -2 Z"/>' +
      '<circle class="mo-surprised" r="4"/>' +
      '<path class="mo-flat" d="M-6 1 H6"/>' +
      '<path class="mo-think" d="M-6 2 Q0 -1 8 -2"/>' +
      '<path class="mo-sad" d="M-7 3 Q0 -4 7 3"/>' +
      '</g>' +
      // thought bubbles + zzz
      '<g class="eka-dots"><circle cx="134" cy="30" r="3.2"/><circle cx="146" cy="19" r="4.4"/><circle cx="156" cy="5" r="5.6"/></g>' +
      '<g class="eka-zzz"><text x="124" y="30" font-size="15" font-weight="800">z</text><text x="136" y="18" font-size="19" font-weight="800">Z</text></g>' +
      '</g></svg>'
    );
  }

  function applyMood(mood) {
    robots.forEach(function (el) {
      if (!el.isConnected) { robots.delete(el); return; }
      el.setAttribute('data-mood', mood);
    });
  }
  function currentMood() { return reactTimer ? reactTimer.mood : baseMood; }

  function setBase(mood) {
    baseMood = mood;
    if (!reactTimer) applyMood(baseMood);
  }

  function react(mood, ms) {
    if (reactTimer) clearTimeout(reactTimer.id);
    applyMood(mood);
    reactTimer = {
      mood: mood,
      id: setTimeout(function () { reactTimer = null; applyMood(baseMood); }, ms || 2200),
    };
    resetSleep();
  }

  function resetSleep() {
    clearTimeout(sleepTimer);
    if (baseMood === 'sleepy') setBase('idle');
    sleepTimer = setTimeout(function () {
      if (!reactTimer && (baseMood === 'idle')) setBase('sleepy');
    }, 60000);
  }

  function clickReact() {
    var mood = REACTIONS[reactIndex % REACTIONS.length];
    reactIndex += 1;
    react(mood, 2400);
  }

  // Create a robot element. `opts.onClick` runs after the reaction.
  function robot(opts) {
    opts = opts || {};
    var wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.className = 'eka-bot' + (opts.className ? ' ' + opts.className : '');
    wrap.setAttribute('aria-label', opts.label || S().open);
    wrap.innerHTML = robotSvg();
    var svg = wrap.querySelector('svg');
    robots.add(svg);
    svg.setAttribute('data-mood', currentMood());
    wrap.addEventListener('click', function () {
      clickReact();
      if (opts.onClick) opts.onClick();
    });
    return wrap;
  }

  // ---- eyes follow the pointer ------------------------------------------------
  var pending = null;
  document.addEventListener('pointermove', function (e) {
    resetSleep();
    pending = e;
    if (pending && !document.__ekaRaf) {
      document.__ekaRaf = requestAnimationFrame(function () {
        document.__ekaRaf = 0;
        var ev = pending;
        robots.forEach(function (svg) {
          if (!svg.isConnected) return;
          var r = svg.getBoundingClientRect();
          var dx = ev.clientX - (r.left + r.width / 2);
          var dy = ev.clientY - (r.top + r.height / 2);
          var d = Math.max(Math.hypot(dx, dy), 1);
          var k = Math.min(d / 220, 1);
          svg.style.setProperty('--lx', ((dx / d) * k).toFixed(3));
          svg.style.setProperty('--ly', ((dy / d) * k).toFixed(3));
        });
      });
    }
  }, { passive: true });

  // ---- app state -> base mood ---------------------------------------------------
  function sync(app) {
    if (!app) return;
    if (chat && chat.waiting) return; // chat owns the mood while it waits for a reply
    if (app.working) setBase('working');
    else if (app.attention) setBase('surprised');
    else if (app.done) setBase('happy');
    else if (baseMood !== 'sleepy') setBase('idle');
  }

  // ---- floating chat (talks to the real backend agent) --------------------------------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function apiBase() {
    return (window.EkaPaaraApi && window.EkaPaaraApi.base) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8000' : 'https://onepath-9rc2.onrender.com');
  }

  function post(path, body) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 45000);
    return fetch(apiBase() + path, {
      method: 'POST',
      headers: Object.assign({ 'Content-Type': 'application/json' },
        window.EkaAccount && window.EkaAccount.authHeader ? window.EkaAccount.authHeader() : {}),
      body: JSON.stringify(body || {}), signal: ctrl.signal,
    }).then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }

  function addBubble(who, text) {
    var b = el('div', 'eka-msg eka-msg--' + who);
    b.textContent = text;
    chat.log.appendChild(b);
    chat.log.scrollTop = chat.log.scrollHeight;
    return b;
  }

  function clearActions() { chat.actions.textContent = ''; }

  function addActions(status) {
    clearActions();
    var s = S();
    if (status === 'awaiting_approval') {
      var yes = el('button', 'eka-act eka-act--yes', s.yes);
      var no = el('button', 'eka-act', s.no);
      yes.type = 'button'; no.type = 'button';
      yes.onclick = function () { send('YES'); };
      no.onclick = function () { send('NO'); };
      chat.actions.append(yes, no);
    }
  }

  function ensureCase() {
    if (chat.caseId && chat.caseLang === lang()) return Promise.resolve(chat.caseId);
    if (window.EkaCaseId && !chat.caseId) {
      chat.caseId = window.EkaCaseId;
      chat.caseLang = lang();
      chat.seen = 0;
      startPolling();
      return Promise.resolve(chat.caseId);
    }
    return post('/api/cases', { language: lang() }).then(function (r) {
      chat.caseId = r.case_id; chat.caseLang = lang(); chat.seen = 0; window.EkaCaseId = r.case_id; startPolling(); return r.case_id;
    });
  }

  function send(text, files) {
    text = (text || '').trim();
    if ((!text && !(files && files.length)) || chat.waiting) return;
    addBubble('user', text || files.join(', '));
    clearActions();
    chat.input.value = '';
    chat.waiting = true;
    var typing = addBubble('bot', '');
    typing.classList.add('eka-msg--typing');
    typing.innerHTML = '<span></span><span></span><span></span>';
    chat.panel.setAttribute('aria-busy', 'true');
    setBase('thinking');
    ensureCase()
      .then(function (id) { return post('/api/cases/' + id + '/chat', { text: text, files: files || [], language: lang() }); })
      .then(function (r) {
        typing.remove();
        addBubble('bot', r.reply);
        var status = r.case && r.case.status;
        chat.waiting = false;
        setBase('idle');
        if (status === 'ready') react('happy', 3200);
        else if (status === 'awaiting_approval') react('surprised', 2200);
        else react('happy', 1800);
        addActions(status);
      })
      .catch(function () {
        typing.remove();
        chat.waiting = false;
        setBase('idle');
        addBubble('bot', S().offline);
        react('sad', 3200);
      })
      .then(function () { chat.panel.removeAttribute('aria-busy'); });
  }

  // Officer replies: while a case exists, check every few seconds for a decision from the admin desk.
  function startPolling() {
    clearInterval(chat.poll);
    chat.poll = setInterval(function () {
      if (!chat.caseId || document.hidden) return;
      fetch(apiBase() + '/api/cases/' + chat.caseId + '/updates').then(function (r) { return r.ok ? r.json() : null; }).then(function (u) {
        if (!u || !u.history) return;
        var fresh = u.history.slice(chat.seen); chat.seen = u.history.length;
        fresh.forEach(function (e) {
          var s = S(), head = e.action === 'approve' ? s.offApprove : e.action === 'reject' ? s.offReject : s.offInfo;
          var b = addBubble('bot', s.officer + ': ' + head + (e.note ? '\n\n' + e.note : ''));
          b.classList.add('eka-msg--officer');
        });
        if (fresh.length) {
          react(fresh[fresh.length - 1].action === 'approve' ? 'happy' : 'surprised', 3000);
          if (chat.panel.hidden) {
            fabTip.textContent = '';
            if (window.EkaIcons) fabTip.append(window.EkaIcons.el('mail', 16));
            fabTip.append(' ' + S().officer);
            fabTip.hidden = false;
            fabTip.classList.add('is-on');
          }
        }
      }).catch(function () {});
    }, 5000);
  }

  // ---- officer messages: a second channel next to Eka, for things like a problem with a document ----
  var SEEN_KEY = 'ekapaara-off-seen';
  function loadSeen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { return []; } }
  var off = { threads: {}, msgs: [], seen: loadSeen() };
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(off.seen.slice(-300))); } catch (e) {} }
  function caseIds() {
    var a = [];
    if (chat && chat.caseId) a.push(chat.caseId);
    if (window.EkaCaseId && a.indexOf(window.EkaCaseId) < 0) a.push(window.EkaCaseId);
    return a;
  }
  // Officer messages belong to an account: nothing about them is shown, fetched or alerted until the person is signed in.
  function signedIn() { return !!(window.EkaAccount && window.EkaAccount.user()); }
  function syncAccess() {
    var on = signedIn();
    if (!on) { off.threads = {}; off.msgs = []; }
    if (chat) {
      chat.tabOff.parentNode.hidden = !on;
      if (!on && chat.tab === 'officer') showTab('eka');
    }
    updateBadge();
    if (!on) fab.classList.remove('has-alert');
  }
  function unread() { return off.msgs.filter(function (m) { return m.sender === 'officer' && off.seen.indexOf(m.id) < 0; }); }
  function merge() {
    var all = [];
    Object.keys(off.threads).forEach(function (id) { all = all.concat(off.threads[id]); });
    all.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    off.msgs = all;
  }
  function tag(id, msgs) { return msgs.map(function (m) { return Object.assign({ cid: id }, m); }); }
  function officerOpen() { return chat && !chat.panel.hidden && chat.tab === 'officer'; }
  function updateBadge() {
    var n = unread().length;
    if (chat && chat.badge) { chat.badge.textContent = String(n); chat.badge.hidden = !n; }
    fab.classList.toggle('has-alert', n > 0 && !(chat && !chat.panel.hidden));
  }
  function markSeen() { unread().forEach(function (m) { off.seen.push(m.id); }); saveSeen(); updateBadge(); }

  function renderOfficer() {
    if (!chat || !chat.offLog) return;
    var s = S(), log = chat.offLog, lastIssue = null;
    off.msgs.forEach(function (m) { if (m.sender === 'officer' && m.kind === 'document_issue') lastIssue = m.id; });
    log.textContent = '';
    if (!off.msgs.length) { log.append(el('div', 'eka-off__empty', s.offEmpty)); return; }
    off.msgs.forEach(function (m) {
      var mine = m.sender === 'citizen', b = el('div', 'eka-msg ' + (mine ? 'eka-msg--user' : 'eka-msg--officer') + (m.kind === 'document_issue' ? ' eka-msg--issue' : ''));
      if (m.kind === 'document_issue') {
        var t = el('div', 'eka-issue__t');
        if (window.EkaIcons) t.append(window.EkaIcons.el('ask', 16));
        t.append(document.createTextNode(s.docIssue + (m.doc ? ': ' + m.doc : '')));
        b.append(t);
      }
      b.append(el('div', '', m.body));
      var d = new Date(m.at), when = isNaN(d) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      b.append(el('div', 'eka-msg__at', (mine ? s.offYou : s.officer) + ' · ' + when));
      if (m.id === lastIssue) {
        var up = el('button', 'eka-act eka-act--yes', s.uploadAgain); up.type = 'button';
        up.onclick = function () { showTab('eka'); if (chat.file) chat.file.click(); };
        b.append(up);
      }
      log.append(b);
    });
    log.scrollTop = log.scrollHeight;
  }

  function alertNew() {
    var fresh = unread(), last = fresh[fresh.length - 1];
    if (!last) return;
    react('surprised', 3000);
    if (!chat || chat.panel.hidden) {
      fabTip.textContent = '';
      if (window.EkaIcons) fabTip.append(window.EkaIcons.el('mail', 16));
      fabTip.append(' ' + (last.kind === 'document_issue' ? S().docIssue : S().newMsg));
      fabTip.hidden = false; fabTip.classList.add('is-on');
    }
  }

  function pollOfficer() {
    var ids = caseIds();
    if (!signedIn() || !ids.length || document.hidden) return;
    Promise.all(ids.map(function (id) {
      return fetch(apiBase() + '/api/cases/' + id + '/thread').then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j) off.threads[id] = tag(id, j.messages); }).catch(function () {});
    })).then(function () {
      var before = unread().length, count = off.msgs.length;
      merge();
      if (off.msgs.length !== count) renderOfficer();
      if (officerOpen()) markSeen();
      else { updateBadge(); if (unread().length > before) alertNew(); }
    });
  }

  function sendOfficer(text) {
    text = (text || '').trim();
    if (!text) return;
    var lastOfficer = off.msgs.filter(function (m) { return m.sender === 'officer'; }).pop();
    var cid = (lastOfficer && lastOfficer.cid) || window.EkaCaseId || (chat && chat.caseId);
    if (!cid) { renderOfficer(); return; }
    chat.offInput.value = ''; chat.offSend.disabled = true;
    post('/api/cases/' + cid + '/thread', { body: text }).then(function (r) {
      off.threads[cid] = tag(cid, r.messages); merge(); renderOfficer(); markSeen();
    }).catch(function () {
      chat.offInput.value = text;
      var n = el('div', 'eka-off__err', S().offFail); chat.offLog.append(n); chat.offLog.scrollTop = chat.offLog.scrollHeight;
    }).then(function () { chat.offSend.disabled = false; });
  }

  function showTab(t) {
    if (!chat) return;
    chat.tab = t;
    var eka = t === 'eka';
    chat.log.hidden = chat.chips.hidden = chat.actions.hidden = chat.form.hidden = !eka;
    chat.offView.hidden = eka;
    chat.tabEka.setAttribute('aria-selected', eka ? 'true' : 'false');
    chat.tabOff.setAttribute('aria-selected', eka ? 'false' : 'true');
    if (!eka) { renderOfficer(); markSeen(); chat.offInput.focus({ preventScroll: true }); }
    else chat.input.focus({ preventScroll: true });
  }

  function buildChat() {
    var s = S();
    var panel = el('section', 'eka-chat');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', s.title);
    panel.hidden = true;

    var head = el('header', 'eka-chat__head');
    var titles = el('div', 'eka-chat__titles');
    titles.append(el('strong', '', s.title), el('span', '', s.sub));
    var close = el('button', 'eka-chat__close');
    if (window.EkaIcons) close.append(window.EkaIcons.el('close', 18)); else close.textContent = 'x';
    close.type = 'button'; close.setAttribute('aria-label', s.close);
    close.onclick = closeChat;
    head.append(titles, close);

    var log = el('div', 'eka-chat__log');
    log.setAttribute('aria-live', 'polite');
    var chips = el('div', 'eka-chat__chips');
    var actions = el('div', 'eka-chat__actions');

    var form = el('form', 'eka-chat__form');
    var attach = el('label', 'eka-chat__attach');
    attach.title = s.attach;
    attach.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 12.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    var file = el('input'); file.type = 'file'; file.accept = 'image/*,application/pdf'; file.className = 'sr-only';
    file.setAttribute('aria-label', s.attach);
    file.onchange = function () { if (file.files[0]) { send('', [file.files[0].name]); file.value = ''; } };
    attach.appendChild(file);
    var input = el('input', 'eka-chat__input'); input.type = 'text'; input.placeholder = s.ph;
    input.setAttribute('aria-label', s.ph); input.maxLength = 500;
    var sendBtn = el('button', 'eka-chat__send', s.send); sendBtn.type = 'submit';
    form.append(attach, input, sendBtn);
    form.onsubmit = function (e) { e.preventDefault(); send(input.value); };

    var tabs = el('div', 'eka-tabs'); tabs.setAttribute('role', 'tablist');
    var tabEka = el('button', 'eka-tab', s.tabEka), tabOff = el('button', 'eka-tab', s.tabOff), badge = el('em', 'eka-tab__n', '0');
    tabEka.type = tabOff.type = 'button'; tabEka.setAttribute('role', 'tab'); tabOff.setAttribute('role', 'tab'); badge.hidden = true;
    if (window.EkaIcons) { tabOff.prepend(window.EkaIcons.el('mail', 16)); }
    tabOff.append(badge); tabs.append(tabEka, tabOff);
    tabEka.onclick = function () { showTab('eka'); }; tabOff.onclick = function () { showTab('officer'); };
    var offView = el('div', 'eka-off'); offView.hidden = true;
    var offLog = el('div', 'eka-chat__log'); offLog.setAttribute('aria-live', 'polite'); offLog.setAttribute('aria-label', s.offHint);
    var offForm = el('form', 'eka-chat__form');
    var offInput = el('input', 'eka-chat__input'); offInput.type = 'text'; offInput.placeholder = s.offPh; offInput.setAttribute('aria-label', s.offPh); offInput.maxLength = 500;
    var offSend = el('button', 'eka-chat__send', s.offSend); offSend.type = 'submit';
    offForm.append(offInput, offSend); offForm.onsubmit = function (e) { e.preventDefault(); sendOfficer(offInput.value); };
    offView.append(offLog, offForm);
    panel.append(head, tabs, log, chips, actions, form, offView);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeChat(); });

    chat = { panel: panel, log: log, chips: chips, actions: actions, form: form, input: input, file: file, caseId: null, caseLang: null, waiting: false, greeted: null, tab: 'eka', tabEka: tabEka, tabOff: tabOff, badge: badge, offView: offView, offLog: offLog, offInput: offInput, offSend: offSend };
    document.body.appendChild(panel);
    return chat;
  }

  function fillChips() {
    chat.chips.textContent = '';
    S().chips.forEach(function (label) {
      var c = el('button', 'eka-chip', label); c.type = 'button';
      c.onclick = function () { send(label); };
      chat.chips.appendChild(c);
    });
  }

  function openChat() {
    if (!chat) buildChat();
    if (chat.greeted !== lang()) {
      chat.log.textContent = '';
      chat.caseId = null;
      addBubble('bot', S().hello);
      fillChips();
      chat.greeted = lang();
    }
    chat.panel.hidden = false;
    fab.classList.add('is-open');
    fabTip.hidden = true; fabTip.classList.remove('is-on');
    syncAccess();
    if (signedIn() && unread().length) showTab('officer'); else showTab(signedIn() ? (chat.tab || 'eka') : 'eka');
    updateBadge();
  }
  function closeChat() {
    if (!chat) return;
    chat.panel.hidden = true;
    fab.classList.remove('is-open');
    fabBtn.focus({ preventScroll: true });
  }
  function toggleChat() { (chat && !chat.panel.hidden) ? closeChat() : openChat(); }

  // ---- mount the floating robot ------------------------------------------------------
  var fab = el('div', 'eka-fab no-print');
  var fabTip = el('div', 'eka-fab__tip');
  var fabBtn = robot({ className: 'eka-bot--fab', onClick: toggleChat });
  fab.append(fabTip, fabBtn);

  function mountFab() {
    document.body.appendChild(fab);
    fabTip.textContent = S().tip;
    setTimeout(function () { if (!chat || chat.panel.hidden) fabTip.classList.add('is-on'); }, 1600);
    setTimeout(function () { fabTip.classList.remove('is-on'); }, 7000);
    resetSleep();
    setInterval(pollOfficer, 4000);
    if (window.EkaAccount) window.EkaAccount.onChange(syncAccess);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountFab);
  else mountFab();

  new MutationObserver(function () { fabBtn.setAttribute('aria-label', S().open); fabTip.textContent = S().tip; })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  window.EkaMascot = { robot: robot, react: react, setBase: setBase, sync: sync, open: openChat, close: closeChat };
})();
