(function () {
  'use strict';

  const LANGUAGES = [
    { code: 'si', label: 'සිංහල', speechLang: 'si-LK' },
    { code: 'ta', label: 'தமிழ்', speechLang: 'ta-LK' },
    { code: 'en', label: 'English', speechLang: 'en-US' },
  ];

  const TRANSLATIONS = {
    en: {
      brandTagline: 'Done in one visit',
      prototypeBanner:
        'Frontend prototype with simulated Sri Lankan government services. No real data is sent or stored online.',
      nav: {
        home: 'Home',
        chat: 'Active request',
        pass: 'One-Trip Pass',
        requests: 'My requests',
        startNew: 'Start new request',
        chatTab: 'Chat',
        progressTab: 'Progress',
      },
      home: {
        eyebrow: 'Plain-language errand guide',
        title: 'What do you need help with?',
        subtitle:
          'Explain what you need in everyday words — by typing or speaking. EkaPaara checks what to bring, prepares your paperwork, and asks you before anything is sent.',
        inputPlaceholder: 'Example: I need my university transcript for overseas studies…',
        sendBtn: 'Start',
        voiceBtn: 'Speak',
        voiceListening: 'Listening… Tap to stop',
        shortcutsHeading: 'Common services',
        recentHeading: 'Recent & active errands',
        viewAllRequests: 'View all requests',
        emptyRequests: 'No recent errands yet. Start one above.',
        openRequest: 'Open',
        viewPass: 'View pass',
      },
      shortcuts: {
        transcript: {
          title: 'University transcript',
          desc: 'Official transcript & sealed copy for overseas study or work.',
        },
        police: {
          title: 'Police clearance',
          desc: 'Clearance certificate steps for visa, migration, or employment.',
        },
        nic: {
          title: 'ID renewal',
          desc: 'Renew or replace a Sri Lankan National Identity Card (NIC).',
        },
        utility: {
          title: 'Utility issue',
          desc: 'CEB electricity or Water Board billing & meter complaint check.',
        },
      },
      chat: {
        title: 'EkaPaara Assistant',
        subtitle: 'Guided one-step-at-a-time preparation (Demo)',
        youLabel: 'You',
        assistantLabel: 'EkaPaara',
        workingLabel: 'EkaPaara is checking…',
        placeholder: 'Type your reply or tap a quick option…',
        send: 'Send',
        attach: 'Attach document',
        voice: 'Voice input',
        viewSource: 'View official source (demo)',
        hideSource: 'Hide official source',
        sourceBadge: 'Simulated official reference',
      },
      progress: {
        heading: 'Your progress',
        subheading: 'Tap any step to see what happens and why it matters.',
        steps: {
          understand: {
            title: 'Understand request',
            detail: 'Confirm the exact service, purpose, and office responsible.',
          },
          requirements: {
            title: 'Check official requirements',
            detail: 'List documents, fees, and rules from the office’s published guidelines.',
          },
          documents: {
            title: 'Check documents',
            detail: 'Preview your photos or PDFs locally and check readability before you travel.',
          },
          prepare: {
            title: 'Prepare application',
            detail: 'Draft the request details cleanly so nothing is missing at the counter.',
          },
          approve: {
            title: 'Submit application (requires approval)',
            detail: 'Nothing is submitted until you review every detail and tap Approve.',
          },
          book: {
            title: 'Book appointment',
            detail: 'Reserve a counter slot to avoid waiting in long queues.',
          },
          ready: {
            title: 'Ready for visit',
            detail: 'Your One-Trip Pass and folder checklist are ready for your trip.',
          },
        },
        statuses: {
          done: 'Done',
          in_progress: 'In progress',
          attention: 'Needs your attention',
          approval: 'Waiting for your approval',
          pending: 'Pending',
        },
      },
      documents: {
        heading: 'Upload a sample document',
        hint: 'Your file stays on this device only (demo preview). Accepted: JPG, PNG, PDF up to 10 MB.',
        chooseFile: 'Choose file from device',
        tryClearSample: 'Use clear sample (NIC / Degree copy)',
        tryBlurrySample: 'Test blurry photo ("Please retake")',
        tryErrorSample: 'Test upload error',
        readableTitle: 'Readable',
        readableReason:
          'Text, edges, and reference numbers look clear enough for counter verification (simulated check).',
        retakeTitle: 'Please retake',
        retakeReason:
          'Parts of this image appear dim or slightly blurred. Place the document on a flat surface in daylight and retake without glare.',
        errorTitle: 'Upload did not complete',
        errorReason:
          'This file could not be read or exceeds the 10 MB limit. Try a smaller JPG, PNG, or PDF, or test the clear sample.',
        continueBtn: 'Continue with this document',
        replaceBtn: 'Upload a different file',
      },
      approval: {
        badge: 'Approval required before submitting',
        title: 'Review before EkaPaara submits (Demo)',
        subtitle: 'Please check every detail below. Nothing is sent until you tap Approve.',
        whatHappensLabel: 'What will happen',
        infoSentLabel: 'Information & documents included',
        recipientLabel: 'Who will receive this',
        feeSlotLabel: 'Known fee & appointment slot (demo)',
        approveBtn: 'Approve & submit (Demo)',
        goBackBtn: 'Go back & edit',
        approvedNotice: 'Approved by you — simulated submission complete.',
      },
      pass: {
        title: 'One-Trip Pass',
        subtitle: 'Demo visit plan — keep this handy on your phone or print a copy',
        emptyTitle: 'Your One-Trip Pass is not ready yet',
        emptyBody:
          'Complete the guided steps and approve your request to generate your One-Trip Pass with appointment time and checklist.',
        goToChat: 'Go to active request',
        startDemo: 'Start transcript demo',
        officeLabel: 'Office & Address',
        appointmentLabel: 'Appointment Date & Time',
        referenceLabel: 'Reference Number',
        checklistHeading: 'What to bring in your folder',
        instructionsHeading: 'Visit instructions & demo fee',
        qrLabel: 'Decorative preview only',
        qrNote: 'Show your reference number at Counter 02.',
        savePass: 'Save pass (HTML)',
        printPass: 'Print / Save PDF',
        backToRequest: 'Back to request',
        savedToast: 'Pass downloaded locally to your device.',
      },
      requests: {
        heading: 'My requests & recent errands',
        subheading: 'Resume an ongoing errand or open a saved One-Trip Pass.',
        startNewBtn: 'Start new request',
        activeBadge: 'Current session',
      },
      speech: {
        modalTitle: 'Voice input',
        listening: 'Listening… Speak naturally in Sinhala, Tamil, or English.',
        unsupported:
          'Live microphone voice recognition is not supported in this browser or context. You can pick a sample spoken phrase below to test the flow.',
        denied:
          'Microphone access was blocked. Allow microphone permission or choose a sample spoken phrase below.',
        sampleHeading: 'Try a sample voice phrase:',
        samples: [
          'I need my university transcript for overseas studies',
          'University of Moratuwa',
          'I graduated in 2023',
        ],
        stopBtn: 'Stop listening',
        closeBtn: 'Close',
      },
    },

    si: {
      brandTagline: 'එක ගමනින් වැඩේ ඉවරයි',
      prototypeBanner:
        'මෙය අනුකරණය කළ (simulated) රාජ්‍ය සේවා පූර්වදර්ශනයකි. සැබෑ පුද්ගලික දත්ත කිසිවක් යවනු නොලැබේ.',
      nav: {
        home: 'මුල් පිටුව',
        chat: 'සක්‍රීය ඉල්ලීම',
        pass: 'One-Trip Pass',
        requests: 'මගේ ඉල්ලීම්',
        startNew: 'නව ඉල්ලීමක් අරඹන්න',
        chatTab: 'කතාබහ',
        progressTab: 'ප්‍රගතිය',
      },
      home: {
        eyebrow: 'සරල භාෂාවෙන් රාජ්‍ය සේවා මඟපෙන්වීම',
        title: 'ඔබට උදව් අවශ්‍ය කුමන සේවාවටද?',
        subtitle:
          'ඔබට අවශ්‍ය දේ සාමාන්‍ය වචනවලින් ටයිප් කර හෝ කතා කර කියන්න. රැගෙන යා යුතු ලියකියවිලි පරීක්ෂා කර, ඔබේ අනුමැතියෙන් පසු සියල්ල සූදානම් කරයි.',
        inputPlaceholder: 'උදා: විදේශ අධ්‍යාපනය සඳහා විශ්වවිද්‍යාල transcript එකක් අවශ්‍යයි…',
        sendBtn: 'අරඹන්න',
        voiceBtn: 'කතා කරන්න',
        voiceListening: 'සවන් දෙමින්… නවතන්න',
        shortcutsHeading: 'සුලබ සේවාවන්',
        recentHeading: 'මෑත සහ සක්‍රීය ඉල්ලීම්',
        viewAllRequests: 'සියලු ඉල්ලීම් බලන්න',
        emptyRequests: 'තවම ඉල්ලීම් නොමැත. ඉහතින් නව ඉල්ලීමක් අරඹන්න.',
        openRequest: 'විවෘත කරන්න',
        viewPass: 'Pass බලන්න',
      },
      shortcuts: {
        transcript: {
          title: 'විශ්වවිද්‍යාල Transcript',
          desc: 'විදේශ අධ්‍යාපන හෝ රැකියා සඳහා නිල transcript පිටපත.',
        },
        police: {
          title: 'පොලිස් නිෂ්කාශන වාර්තාව',
          desc: 'වීසා හෝ රැකියා සඳහා පොලිස් වාර්තාව ලබාගැනීමේ පියවර.',
        },
        nic: {
          title: 'හැඳුනුම්පත අලුත් කිරීම',
          desc: 'ජාතික හැඳුනුම්පත (NIC) අලුත් කිරීම හෝ නැවත ලබාගැනීම.',
        },
        utility: {
          title: 'විදුලි / ජල ගැටලුවක්',
          desc: 'CEB හෝ ජල සම්පාදන බිල්පත් හා මීටර් පැමිණිලි පරීක්ෂාව.',
        },
      },
      chat: {
        title: 'EkaPaara සහායකයා',
        subtitle: 'පියවරෙන් පියවර සරල මඟපෙන්වීම (Demo)',
        youLabel: 'ඔබ',
        assistantLabel: 'EkaPaara',
        workingLabel: 'EkaPaara පරීක්ෂා කරමින්…',
        placeholder: 'ඔබේ පිළිතුර ටයිප් කරන්න හෝ පහත විකල්පයක් තෝරන්න…',
        send: 'යවන්න',
        attach: 'ලියවිල්ලක් අමුණන්න',
        voice: 'හඬ ආදානය',
        viewSource: 'නිල මූලාශ්‍රය බලන්න (demo)',
        hideSource: 'නිල මූලාශ්‍රය වසන්න',
        sourceBadge: 'අනුකරණය කළ නිල යොමුව',
      },
      progress: {
        heading: 'ඔබේ ප්‍රගතිය',
        subheading: 'එක් එක් පියවරේ විස්තර බැලීමට එය මත තට්ටු කරන්න.',
        steps: {
          understand: {
            title: 'ඉල්ලීම හඳුනාගැනීම',
            detail: 'අවශ්‍ය සේවාව, අරමුණ සහ අදාළ කාර්යාලය තහවුරු කිරීම.',
          },
          requirements: {
            title: 'නිල අවශ්‍යතා පරීක්ෂාව',
            detail: 'අදාළ කාර්යාලයේ මාර්ගෝපදේශ අනුව ලියකියවිලි හා ගාස්තු ලැයිස්තුගත කිරීම.',
          },
          documents: {
            title: 'ලියකියවිලි පරීක්ෂාව',
            detail: 'යාමට පෙර ඔබේ ඡායාරූප හෝ PDF පැහැදිලිදැයි ඔබේ උපාංගය තුළම පරීක්ෂා කිරීම.',
          },
          prepare: {
            title: 'අයදුම්පත සැකසීම',
            detail: 'කවුන්ටරයේදී අඩුපාඩු නොවන ලෙස තොරතුරු පිළියෙළ කිරීම.',
          },
          approve: {
            title: 'අයදුම්පත යොමු කිරීම (අනුමැතිය අවශ්‍යයි)',
            detail: 'ඔබ සියලු විස්තර පරීක්ෂා කර අනුමත කරන තුරු කිසිවක් යවනු නොලැබේ.',
          },
          book: {
            title: 'වේලාවක් වෙන් කිරීම',
            detail: 'පෝලිම්වල රැඳී නොසිට කවුන්ටර වේලාවක් වෙන් කිරීම.',
          },
          ready: {
            title: 'ගමනට සූදානම්',
            detail: 'ඔබේ One-Trip Pass සහ රැගෙන යා යුතු ලැයිස්තුව සූදානම්ය.',
          },
        },
        statuses: {
          done: 'අවසන්',
          in_progress: 'ක්‍රියාත්මකයි',
          attention: 'ඔබේ අවධානය අවශ්‍යයි',
          approval: 'ඔබේ අනුමැතිය බලාපොරොත්තුවෙන්',
          pending: 'ඉදිරියට',
        },
      },
      documents: {
        heading: 'නියැදි ලියවිල්ලක් උඩුගත කරන්න',
        hint: 'ඔබේ ගොනුව ඔබේ උපාංගයේම රැඳේ (demo). JPG, PNG, PDF (උපරිම 10 MB).',
        chooseFile: 'උපාංගයෙන් ගොනුවක් තෝරන්න',
        tryClearSample: 'පැහැදිලි නියැදියක් යොදන්න',
        tryBlurrySample: 'බොඳ ඡායාරූපයක් පරීක්ෂා කරන්න',
        tryErrorSample: 'උඩුගත කිරීමේ දෝෂයක් පරීක්ෂා කරන්න',
        readableTitle: 'පැහැදිලියි (Readable)',
        readableReason:
          'අකුරු, දාර සහ යොමු අංක කවුන්ටර පරීක්ෂාව සඳහා ප්‍රමාණවත් පරිදි පැහැදිලිය (අනුකරණය කළ පරීක්ෂාව).',
        retakeTitle: 'නැවත ඡායාරූපයක් ගන්න (Please retake)',
        retakeReason:
          'මෙහි කොටස් අඳුරු හෝ බොඳ වී ඇත. හොඳ ආලෝකය ඇති තැනක සමතලා මතුපිටක තබා නැවත ගන්න.',
        errorTitle: 'උඩුගත කිරීම අසාර්ථකයි',
        errorReason:
          'ගොනුව කියවීමට නොහැකි හෝ 10 MB ඉක්මවයි. කුඩා JPG, PNG හෝ PDF ගොනුවක් උත්සාහ කරන්න.',
        continueBtn: 'මෙම ලියවිල්ල සමඟ ඉදිරියට යන්න',
        replaceBtn: 'වෙනත් ගොනුවක් තෝරන්න',
      },
      approval: {
        badge: 'යොමු කිරීමට පෙර අනුමැතිය අවශ්‍යයි',
        title: 'යොමු කිරීමට පෙර පරීක්ෂා කරන්න (Demo)',
        subtitle: 'ඔබ "අනුමත කරන්න" ඔබන තුරු කිසිවක් යවනු නොලැබේ.',
        whatHappensLabel: 'සිදුවන දේ',
        infoSentLabel: 'ඇතුළත් තොරතුරු හා ලියකියවිලි',
        recipientLabel: 'ලබන ආයතනය',
        feeSlotLabel: 'ගාස්තු සහ වෙන්කළ වේලාව (demo)',
        approveBtn: 'අනුමත කර යොමු කරන්න (Demo)',
        goBackBtn: 'ආපසු ගොස් වෙනස් කරන්න',
        approvedNotice: 'ඔබ අනුමත කළා — අනුකරණය කළ යොමු කිරීම සම්පූර්ණයි.',
      },
      pass: {
        title: 'One-Trip Pass',
        subtitle: 'Demo සංචාර සැලැස්ම — දුරකථනයේ තබා ගන්න හෝ මුද්‍රණය කරන්න',
        emptyTitle: 'ඔබේ One-Trip Pass තවම සූදානම් නැත',
        emptyBody:
          'One-Trip Pass ලබා ගැනීමට මඟපෙන්වන පියවර සම්පූර්ණ කර ඔබේ අයදුම්පත අනුමත කරන්න.',
        goToChat: 'සක්‍රීය ඉල්ලීමට යන්න',
        startDemo: 'Transcript demo අරඹන්න',
        officeLabel: 'කාර්යාලය සහ ලිපිනය',
        appointmentLabel: 'දිනය සහ වේලාව',
        referenceLabel: 'යොමු අංකය',
        checklistHeading: 'රැගෙන යා යුතු ලියකියවිලි',
        instructionsHeading: 'උපදෙස් සහ demo ගාස්තුව',
        qrLabel: 'අලංකරණ දර්ශනයක් පමණි',
        qrNote: 'කවුන්ටර 02 හිදී ඔබේ යොමු අංකය පෙන්වන්න.',
        savePass: 'Pass සුරකින්න (HTML)',
        printPass: 'මුද්‍රණය / PDF',
        backToRequest: 'ඉල්ලීම වෙත ආපසු',
        savedToast: 'Pass ඔබේ උපාංගයට බාගත විය.',
      },
      requests: {
        heading: 'මගේ ඉල්ලීම් සහ මෑත කටයුතු',
        subheading: 'පවතින ඉල්ලීමක් ඉදිරියට ගෙන යන්න හෝ One-Trip Pass විවෘත කරන්න.',
        startNewBtn: 'නව ඉල්ලීමක් අරඹන්න',
        activeBadge: 'වත්මන් සැසිය',
      },
      speech: {
        modalTitle: 'හඬ ආදානය',
        listening: 'සවන් දෙමින්… සිංහල, දෙමළ හෝ ඉංග්‍රීසියෙන් කතා කරන්න.',
        unsupported:
          'මෙම බ්‍රව්සරයේ සජීවී හඬ හඳුනාගැනීමට සහාය නොදක්වයි. පරීක්ෂා කිරීමට පහත නියැදි වාක්‍යයක් තෝරන්න.',
        denied:
          'මයික්‍රොෆෝන් අවසරය අවහිර කර ඇත. අවසර ලබා දෙන්න හෝ පහත නියැදියක් තෝරන්න.',
        sampleHeading: 'නියැදි හඬ වාක්‍යයක් උත්සාහ කරන්න:',
        samples: [
          'විදේශ අධ්‍යාපනය සඳහා මට university transcript එකක් අවශ්‍යයි',
          'University of Moratuwa',
          '2023',
        ],
        stopBtn: 'නවතන්න',
        closeBtn: 'වසන්න',
      },
    },

    ta: {
      brandTagline: 'ஒரே பயணத்தில் பணி முடியும்',
      prototypeBanner:
        'இது உருவகப்படுத்தப்பட்ட (simulated) அரச சேவை முன்மாதிரி. உண்மையான தனிப்பட்ட தரவு எதுவும் அனுப்பப்படாது.',
      nav: {
        home: 'முகப்பு',
        chat: 'நடப்பு கோரிக்கை',
        pass: 'One-Trip Pass',
        requests: 'எனது கோரிக்கைகள்',
        startNew: 'புதிய கோரிக்கை தொடங்கு',
        chatTab: 'உரையாடல்',
        progressTab: 'முன்னேற்றம்',
      },
      home: {
        eyebrow: 'எளிய மொழியில் அரச சேவை வழிகாட்டி',
        title: 'உங்களுக்கு எந்த சேவைக்கு உதவி தேவை?',
        subtitle:
          'உங்கள் தேவையை சாதாரண வார்த்தைகளில் தட்டச்சு செய்யுங்கள் அல்லது பேசுங்கள். தேவையான ஆவணங்களைச் சரிபார்த்து, உங்கள் ஒப்புதலுக்குப் பிறகே விண்ணப்பம் தயாரிக்கப்படும்.',
        inputPlaceholder: 'எ.கா: வெளிநாட்டு கல்விக்காக பல்கலைக்கழக transcript தேவை…',
        sendBtn: 'தொடங்கு',
        voiceBtn: 'பேசுங்கள்',
        voiceListening: 'கேட்கிறது… நிறுத்த அழுத்தவும்',
        shortcutsHeading: 'பொதுவான சேவைகள்',
        recentHeading: 'சமீபத்திய மற்றும் நடப்பு கோரிக்கைகள்',
        viewAllRequests: 'அனைத்து கோரிக்கைகள்',
        emptyRequests: 'தற்போது கோரிக்கைகள் இல்லை. மேலே ஒன்றைத் தொடங்கவும்.',
        openRequest: 'திற',
        viewPass: 'Pass பார்',
      },
      shortcuts: {
        transcript: {
          title: 'பல்கலைக்கழக Transcript',
          desc: 'வெளிநாட்டு கல்வி அல்லது வேலைக்கான அதிகாரப்பூர்வ transcript.',
        },
        police: {
          title: 'காவல்துறை நற்சான்றிதழ்',
          desc: 'விசா அல்லது வேலைக்கான Police clearance படிநிலைகள்.',
        },
        nic: {
          title: 'அடையாள அட்டை புதுப்பிப்பு',
          desc: 'இலங்கை தேசிய அடையாள அட்டை (NIC) புதுப்பிப்பு அல்லது மாற்று.',
        },
        utility: {
          title: 'மின்சாரம் / நீர் பிரச்சினை',
          desc: 'CEB அல்லது நீர் வாரிய கட்டண மற்றும் மீட்டர் புகார் சரிபார்ப்பு.',
        },
      },
      chat: {
        title: 'EkaPaara உதவியாளர்',
        subtitle: 'படிப்படியான எளிய வழிகாட்டல் (Demo)',
        youLabel: 'நீங்கள்',
        assistantLabel: 'EkaPaara',
        workingLabel: 'EkaPaara சரிபார்க்கிறது…',
        placeholder: 'உங்கள் பதிலை தட்டச்சு செய்யுங்கள் அல்லது கீழே உள்ள விருப்பத்தைத் தேர்ந்தெடுக்கவும்…',
        send: 'அனுப்பு',
        attach: 'ஆவணம் இணைக்கவும்',
        voice: 'குரல் உள்ளீடு',
        viewSource: 'அதிகாரப்பூர்வ ஆதாரம் பார் (demo)',
        hideSource: 'ஆதாரத்தை மறை',
        sourceBadge: 'உருவகப்படுத்தப்பட்ட அதிகாரப்பூர்வ குறிப்பு',
      },
      progress: {
        heading: 'உங்கள் முன்னேற்றம்',
        subheading: 'விளக்கத்தைப் பார்க்க எந்தப் படியையும் தட்டவும்.',
        steps: {
          understand: {
            title: 'கோரிக்கையைப் புரிந்துகொள்ளுதல்',
            detail: 'தேவையான சேவை, நோக்கம் மற்றும் பொறுப்பான அலுவலகத்தை உறுதிப்படுத்துதல்.',
          },
          requirements: {
            title: 'அதிகாரப்பூர்வ தேவைகளைச் சரிபார்த்தல்',
            detail: 'அலுவலக வழிகாட்டுதல்களின் அடிப்படையில் ஆவணங்கள் மற்றும் கட்டணங்களைப் பட்டியலிடுதல்.',
          },
          documents: {
            title: 'ஆவணங்களைச் சரிபார்த்தல்',
            detail: 'செல்லும் முன் உங்கள் புகைப்படம் அல்லது PDF தெளிவாக உள்ளதா எனச் சாதனத்தில் சரிபார்த்தல்.',
          },
          prepare: {
            title: 'விண்ணப்பம் தயாரித்தல்',
            detail: 'கவுண்டரில் எதுவும் விடுபடாதவாறு விவரங்களைத் தெளிவாகத் தயாரித்தல்.',
          },
          approve: {
            title: 'விண்ணப்பம் சமர்ப்பிப்பு (ஒப்புதல் தேவை)',
            detail: 'நீங்கள் அனைத்து விவரங்களையும் சரிபார்த்து ஒப்புதல் அளிக்கும் வரை எதுவும் அனுப்பப்படாது.',
          },
          book: {
            title: 'நேரம் முன்பதிவு',
            detail: 'நீண்ட வரிசையைத் தவிர்க்க கவுண்டர் நேரத்தை முன்பதிவு செய்தல்.',
          },
          ready: {
            title: 'பயணத்திற்குத் தயார்',
            detail: 'உங்கள் One-Trip Pass மற்றும் எடுத்துச் செல்ல வேண்டிய பட்டியல் தயார்.',
          },
        },
        statuses: {
          done: 'முடிந்தது',
          in_progress: 'செயல்பாட்டில்',
          attention: 'உங்கள் கவனம் தேவை',
          approval: 'உங்கள் ஒப்புதலுக்காகக் காத்திருக்கிறது',
          pending: 'நிலுவையில்',
        },
      },
      documents: {
        heading: 'மாதிரி ஆவணத்தைப் பதிவேற்றவும்',
        hint: 'உங்கள் கோப்பு இந்தச் சாதனத்தில் மட்டுமே இருக்கும் (demo). JPG, PNG, PDF (அதிகபட்சம் 10 MB).',
        chooseFile: 'சாதனத்திலிருந்து கோப்பைத் தேர்ந்தெடுக்கவும்',
        tryClearSample: 'தெளிவான மாதிரியைப் பயன்படுத்து',
        tryBlurrySample: 'மங்கலான படத்தைச் சோதிக்கவும்',
        tryErrorSample: 'பதிவேற்றப் பிழையைச் சோதிக்கவும்',
        readableTitle: 'படிக்கக்கூடியது (Readable)',
        readableReason:
          'எழுத்துக்கள், விளிம்புகள் மற்றும் குறிப்பு எண்கள் கவுண்டர் சரிபார்ப்புக்குத் தெளிவாக உள்ளன (மாதிரிச் சோதனை).',
        retakeTitle: 'மீண்டும் படம் எடுக்கவும் (Please retake)',
        retakeReason:
          'படத்தின் சில பகுதிகள் மங்கலாக அல்லது இருட்டாக உள்ளன. பகல் வெளிச்சத்தில் சமமான இடத்தில் வைத்து மீண்டும் எடுக்கவும்.',
        errorTitle: 'பதிவேற்றம் முடியவில்லை',
        errorReason:
          'கோப்பைப் படிக்க முடியவில்லை அல்லது 10 MB வரம்பை மீறியுள்ளது. சிறிய JPG, PNG அல்லது PDF முயற்சிக்கவும்.',
        continueBtn: 'இந்த ஆவணத்துடன் தொடரவும்',
        replaceBtn: 'வேறு கோப்பைத் தேர்ந்தெடுக்கவும்',
      },
      approval: {
        badge: 'சமர்ப்பிக்கும் முன் ஒப்புதல் தேவை',
        title: 'சமர்ப்பிக்கும் முன் சரிபார்க்கவும் (Demo)',
        subtitle: 'நீங்கள் ஒப்புதல் அளிக்கும் வரை எதுவும் அனுப்பப்படாது.',
        whatHappensLabel: 'என்ன நடக்கும்',
        infoSentLabel: 'சேர்க்கப்பட்ட தகவல்கள் மற்றும் ஆவணங்கள்',
        recipientLabel: 'பெறும் அலுவலகம்',
        feeSlotLabel: 'கட்டணம் மற்றும் முன்பதிவு நேரம் (demo)',
        approveBtn: 'ஒப்புதல் அளித்து சமர்ப்பி (Demo)',
        goBackBtn: 'பின் சென்று திருத்து',
        approvedNotice: 'நீங்கள் ஒப்புதல் அளித்தீர்கள் — மாதிரி சமர்ப்பிப்பு முடிந்தது.',
      },
      pass: {
        title: 'One-Trip Pass',
        subtitle: 'Demo பயணத் திட்டம் — தொலைபேசியில் சேமிக்கவும் அல்லது அச்சிடவும்',
        emptyTitle: 'உங்கள் One-Trip Pass இன்னும் தயாராகவில்லை',
        emptyBody:
          'உங்கள் One-Trip Pass பெற வழிகாட்டப்பட்ட படிகளை முடித்து ஒப்புதல் அளிக்கவும்.',
        goToChat: 'நடப்பு கோரிக்கைக்குச் செல்',
        startDemo: 'Transcript demo தொடங்கு',
        officeLabel: 'அலுவலகம் மற்றும் முகவரி',
        appointmentLabel: 'தேதி மற்றும் நேரம்',
        referenceLabel: 'குறிப்பு எண்',
        checklistHeading: 'உங்கள் கோப்பில் எடுத்துச் செல்ல வேண்டியவை',
        instructionsHeading: 'வழிமுறைகள் மற்றும் demo கட்டணம்',
        qrLabel: 'அலங்கார மாதிரி மட்டுமே',
        qrNote: 'கவுண்டர் 02 இல் உங்கள் குறிப்பு எண்ணைக் காட்டவும்.',
        savePass: 'Pass சேமி (HTML)',
        printPass: 'அச்சிடு / PDF',
        backToRequest: 'கோரிக்கைக்குத் திரும்பு',
        savedToast: 'Pass உங்கள் சாதனத்தில் பதிவிறக்கப்பட்டது.',
      },
      requests: {
        heading: 'எனது கோரிக்கைகள் & சமீபத்திய பணிகள்',
        subheading: 'நடப்பு கோரிக்கையைத் தொடரவும் அல்லது சேமித்த One-Trip Pass ஐத் திறக்கவும்.',
        startNewBtn: 'புதிய கோரிக்கை தொடங்கு',
        activeBadge: 'தற்போதைய அமர்வு',
      },
      speech: {
        modalTitle: 'குரல் உள்ளீடு',
        listening: 'கேட்கிறது… சிங்களம், தமிழ் அல்லது ஆங்கிலத்தில் பேசுங்கள்.',
        unsupported:
          'இந்த உலாவியில் நேரடி குரல் அறிதல் ஆதரிக்கப்படவில்லை. கீழே உள்ள மாதிரி வாக்கியத்தைத் தேர்ந்தெடுக்கலாம்.',
        denied:
          'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அனுமதி அளிக்கவும் அல்லது கீழே ஒரு மாதிரி வாக்கியத்தைத் தேர்ந்தெடுக்கவும்.',
        sampleHeading: 'மாதிரி குரல் வாக்கியத்தை முயற்சிக்கவும்:',
        samples: [
          'வெளிநாட்டு கல்விக்காக எனக்கு university transcript தேவை',
          'University of Moratuwa',
          '2023',
        ],
        stopBtn: 'நிறுத்து',
        closeBtn: 'மூடு',
      },
    },
  };

  const UNIVERSITY_OFFICES = {
    'University of Moratuwa': {
      officeName: 'Examinations & Student Records Division — University of Moratuwa (Simulated Demo Office)',
      address: 'Bandaranayake Mawatha, Katubedda, Moratuwa 10400',
      sourceName: 'University Examinations Branch — Official Transcript Guideline (Demo Reference)',
      sourceCode: 'UOM-EXAM-TR-2026',
      fee: 'LKR 1,500 (per sealed overseas set — demo estimate)',
      counter: 'Counter 02, Ground Floor, Administration Block',
    },
    'University of Peradeniya': {
      officeName: 'Student Registration & Examinations Branch — University of Peradeniya (Simulated Demo Office)',
      address: 'Senate Building, Galaha Road, Peradeniya 20400',
      sourceName: 'Peradeniya Examinations Division — Transcript Circular (Demo Reference)',
      sourceCode: 'UOP-REG-TR-2026',
      fee: 'LKR 1,500 (per sealed overseas set — demo estimate)',
      counter: 'Window 04, Senate Building Ground Floor',
    },
    'University of Colombo': {
      officeName: 'Examinations Branch — University of Colombo (Simulated Demo Office)',
      address: '94 Cumaratunga Munidasa Mawatha, Colombo 00300',
      sourceName: 'UoC Academic & Examinations Unit — Transcript Rules (Demo Reference)',
      sourceCode: 'UOC-ACAD-TR-2026',
      fee: 'LKR 1,750 (per sealed overseas set — demo estimate)',
      counter: 'Academic Records Desk, College House',
    },
    'University of Kelaniya': {
      officeName: 'Examinations Division — University of Kelaniya (Simulated Demo Office)',
      address: 'Kandy Road, Dalugama, Kelaniya 11600',
      sourceName: 'UoK Examinations Branch — Overseas Transcript Notice (Demo Reference)',
      sourceCode: 'UOK-EXAM-TR-2026',
      fee: 'LKR 1,500 (per sealed overseas set — demo estimate)',
      counter: 'Counter 03, Administration Building',
    },
  };

  const STEP_KEYS = [
    'understand',
    'requirements',
    'documents',
    'prepare',
    'approve',
    'book',
    'ready',
  ];

  const TRANSCRIPT_STAGES = {
    IDLE: 'idle',
    ASK_UNIVERSITY: 'ask_university',
    ASK_YEAR: 'ask_year',
    REQUIREMENTS_SHOWN: 'requirements_shown',
    AWAITING_APPROVAL: 'awaiting_approval',
    COMPLETED: 'completed',
  };

  const INITIAL_RECENT_REQUESTS = [
    {
      id: 'req-demo-nic',
      serviceId: 'nic',
      title: {
        en: 'NIC Renewal (Address Update)',
        si: 'හැඳුනුම්පත අලුත් කිරීම (ලිපිනය වෙනස් කිරීම)',
        ta: 'NIC புதுப்பிப்பு (முகவரி மாற்றம்)',
      },
      office: 'Department for Registration of Persons — Battaramulla (Demo)',
      updatedLabel: '2 days ago',
      statusBadge: 'done',
      hasPass: true,
      passData: {
        referenceNumber: 'EP-NIC-2026-1904',
        officeName: 'Department for Registration of Persons — Suhurupaya (Simulated Demo)',
        officeAddress: 'Suhurupaya, Sri Subhuthipura Road, Battaramulla 10120',
        appointmentDate: 'Monday, 14 Dec 2026',
        appointmentTime: '10:15 AM – 10:45 AM',
        feeNote: 'LKR 1,000 One-Day Service fee (demo estimate, pay at counter)',
        instructions:
          'Arrive 15 minutes early. Bring Grama Niladhari certified form and original birth certificate.',
        checklist: [
          'Original Birth Certificate + 1 photocopy',
          'Grama Niladhari certified application (Form DRP/1/7/8)',
          'Existing National Identity Card (NIC)',
          'ICAO-standard studio photo receipt',
          'Demo counter fee: LKR 1,000',
        ],
      },
    },
    {
      id: 'req-demo-police',
      serviceId: 'police',
      title: {
        en: 'Police Clearance Certificate',
        si: 'පොලිස් නිෂ්කාශන වාර්තාව',
        ta: 'காவல்துறை நற்சான்றிதழ்',
      },
      office: 'Police Clearance Division — Colombo 01 (Demo)',
      updatedLabel: 'Last week',
      statusBadge: 'attention',
      hasPass: false,
    },
  ];

  function createInitialSteps(activeStatuses) {
    const map = activeStatuses || {};
    return STEP_KEYS.map(function (key) {
      return { key: key, status: map[key] || 'pending' };
    });
  }

  function getOfficeInfo(universityName) {
    return (
      UNIVERSITY_OFFICES[universityName] || {
        officeName:
          'Examinations & Student Records Division — ' +
          (universityName || 'Selected University') +
          ' (Simulated Demo Office)',
        address: 'Main Administration Block, University Campus, Sri Lanka',
        sourceName: 'University Examinations Branch — Official Transcript Guideline (Demo Reference)',
        sourceCode: 'UNI-EXAM-TR-2026',
        fee: 'LKR 1,500 (per sealed overseas set — demo estimate)',
        counter: 'Examinations Records Counter 02',
      }
    );
  }

  window.EkaPaaraData = {
    LANGUAGES: LANGUAGES,
    TRANSLATIONS: TRANSLATIONS,
    UNIVERSITY_OFFICES: UNIVERSITY_OFFICES,
    UNIVERSITIES: Object.keys(UNIVERSITY_OFFICES),
    GRADUATION_YEARS: ['2024', '2023', '2022', '2021', '2020'],
    STEP_KEYS: STEP_KEYS,
    TRANSCRIPT_STAGES: TRANSCRIPT_STAGES,
    INITIAL_RECENT_REQUESTS: INITIAL_RECENT_REQUESTS,
    createInitialSteps: createInitialSteps,
    getOfficeInfo: getOfficeInfo,

    buildWelcomeMessage: function (lang) {
      const copy = {
        en: 'Ayubowan / Vanakkam! Tell me what government or university errand you need to get done. I will guide you one simple step at a time.',
        si: 'ආයුබෝවන්! ඔබට කරගැනීමට අවශ්‍ය රාජ්‍ය හෝ විශ්වවිද්‍යාල කටයුත්ත කියන්න. මම එය පියවරෙන් පියවර සරලව මඟපෙන්වන්නම්.',
        ta: 'வணக்கம்! நீங்கள் முடிக்க வேண்டிய அரச அல்லது பல்கலைக்கழகப் பணியைச் சொல்லுங்கள். ஒரு நேரத்தில் ஒரு எளிய படியாக நான் வழிகாட்டுவேன்.',
      };
      return copy[lang] || copy.en;
    },

    buildQuestionUniversity: function (lang) {
      const copy = {
        en: 'I can help you prepare a university transcript request for overseas studies in one visit.\n\nFirst, which university did you attend?',
        si: 'විදේශ අධ්‍යාපනය සඳහා විශ්වවිද්‍යාල transcript ඉල්ලීම එක ගමනින් සූදානම් කිරීමට මට උදව් කළ හැක.\n\nපළමුව, ඔබ ඉගෙන ගත්තේ කුමන විශ්වවිද්‍යාලයේද?',
        ta: 'வெளிநாட்டு கல்விக்கான பல்கலைக்கழக transcript கோரிக்கையை ஒரே பயணத்தில் முடிக்க நான் உதவ முடியும்.\n\nமுதலில், நீங்கள் எந்தப் பல்கலைக்கழகத்தில் படித்தீர்கள்?',
      };
      return copy[lang] || copy.en;
    },

    buildQuestionYear: function (university, lang) {
      const copy = {
        en: 'Got it — ' + university + '.\n\nWhich year did you graduate (or complete your final exams)?',
        si: 'හොඳයි — ' + university + '.\n\nඔබ උපාධිය ලැබූ (හෝ අවසන් විභාග අවසන් කළ) වර්ෂය කුමක්ද?',
        ta: 'சரி — ' + university + '.\n\nநீங்கள் எந்த ஆண்டு பட்டம் பெற்றீர்கள் (அல்லது இறுதித் தேர்வை முடித்தீர்கள்)?',
      };
      return copy[lang] || copy.en;
    },

    buildRequirementsPayload: function (university, year, lang) {
      const office = getOfficeInfo(university);
      const copy = {
        en:
          'Thanks! Here is what you need for an overseas official transcript from ' +
          university +
          ' (Class of ' +
          year +
          '):\n\n• Copy of your Degree Certificate or Student Record Book\n• Copy of your National Identity Card (NIC) or Passport\n• Full name & postal/email address of the overseas university\n• Prescribed fee: ' +
          office.fee +
          '\n\nNext, let’s check one document photo or PDF on your device so you know it is clear before going.',
        si:
          'ස්තූතියි! ' +
          university +
          ' (' +
          year +
          ' කණ්ඩායම) වෙතින් විදේශීය නිල transcript එකක් සඳහා අවශ්‍ය දේවල් මෙන්න:\n\n• උපාධි සහතිකයේ හෝ ශිෂ්‍ය වාර්තා පොතේ පිටපතක්\n• ජාතික හැඳුනුම්පතේ (NIC) හෝ විදේශ ගමන් බලපත්‍රයේ පිටපතක්\n• විදේශ විශ්වවිද්‍යාලයේ සම්පූර්ණ නම සහ ලිපිනය\n• නියමිත ගාස්තුව: ' +
          office.fee +
          '\n\nඊළඟට, යාමට පෙර ඔබේ ලියවිල්ල පැහැදිලිදැයි ඔබේ උපාංගය තුළම පරීක්ෂා කරමු.',
        ta:
          'நன்றி! ' +
          university +
          ' (' +
          year +
          ' தொகுதி) வெளிநாட்டு அதிகாரப்பூர்வ transcript பெறத் தேவையானவை:\n\n• பட்டச் சான்றிதழ் அல்லது மாணவர் பதிவுப் புத்தக நகல்\n• தேசிய அடையாள அட்டை (NIC) அல்லது கடவுச்சீட்டு நகல்\n• வெளிநாட்டுப் பல்கலைக்கழகத்தின் முழுப் பெயர் மற்றும் முகவரி\n• நிர்ணயிக்கப்பட்ட கட்டணம்: ' +
          office.fee +
          '\n\nஅடுத்து, செல்வதற்கு முன் உங்கள் ஆவணம் தெளிவாக உள்ளதா என உங்கள் சாதனத்திலேயே சரிபார்ப்போம்.',
      };
      return {
        text: copy[lang] || copy.en,
        source: {
          title: office.sourceName,
          code: office.sourceCode,
          officeName: office.officeName,
          updated: 'Updated Oct 2026 (Simulated Prototype Data)',
          summary:
            'Official overseas transcripts are issued in sealed, stamped envelopes by the Examinations Division upon identity verification and fee payment.',
        },
      };
    },

    buildApprovalIntro: function (university, year, docName, lang) {
      const copy = {
        en:
          'Your document (' +
          docName +
          ') passed the readability check. I have prepared your draft transcript application for ' +
          university +
          ' (' +
          year +
          ').\n\nPlease review the summary card below. Nothing will be submitted until you tap Approve.',
        si:
          'ඔබේ ලියවිල්ල (' +
          docName +
          ') පැහැදිලි බව තහවුරු විය. ' +
          university +
          ' (' +
          year +
          ') සඳහා ඔබේ අයදුම්පත් කෙටුම්පත සූදානම් කර ඇත.\n\nපහත සාරාංශ කාඩ්පත පරීක්ෂා කරන්න. ඔබ "අනුමත කරන්න" ඔබන තුරු කිසිවක් යවනු නොලැබේ.',
        ta:
          'உங்கள் ஆவணம் (' +
          docName +
          ') தெளிவாக உள்ளது என உறுதிப்படுத்தப்பட்டது. ' +
          university +
          ' (' +
          year +
          ') க்கான வரைவு விண்ணப்பம் தயாரிக்கப்பட்டுள்ளது.\n\nகீழே உள்ள சுருக்க அட்டையைச் சரிபார்க்கவும். நீங்கள் ஒப்புதல் அளிக்கும் வரை எதுவும் சமர்ப்பிக்கப்படாது.',
      };
      return copy[lang] || copy.en;
    },

    buildConfirmation: function (university, refNo, lang) {
      const office = getOfficeInfo(university);
      const copy = {
        en:
          'Simulated submission complete! Your counter slot is reserved at ' +
          office.officeName +
          '.\n\n• Reference Number: ' +
          refNo +
          '\n• Appointment: Tuesday, 15 Dec 2026, 9:30 AM – 10:00 AM\n• Counter: ' +
          office.counter +
          '\n\nYour One-Trip Pass is ready. Tap "One-Trip Pass" below to save or print it.',
        si:
          'අනුකරණය කළ යොමු කිරීම සම්පූර්ණයි! ' +
          office.officeName +
          ' හි ඔබේ කවුන්ටර වේලාව වෙන් කර ඇත.\n\n• යොමු අංකය: ' +
          refNo +
          '\n• දිනය සහ වේලාව: 2026 දෙසැම්බර් 15 අඟහරුවාදා, පෙ.ව. 9:30 – 10:00\n• කවුන්ටරය: ' +
          office.counter +
          '\n\nඔබේ One-Trip Pass සූදානම්ය. එය සුරැකීමට හෝ මුද්‍රණය කිරීමට පහත බොත්තම ඔබන්න.',
        ta:
          'மாதிரி சமர்ப்பிப்பு முடிந்தது! ' +
          office.officeName +
          ' இல் உங்கள் கவுண்டர் நேரம் முன்பதிவு செய்யப்பட்டுள்ளது.\n\n• குறிப்பு எண்: ' +
          refNo +
          '\n• நேரம்: செவ்வாய், 15 டிசம்பர் 2026, காலை 9:30 – 10:00\n• கவுண்டர்: ' +
          office.counter +
          '\n\nஉங்கள் One-Trip Pass தயார். சேமிக்க அல்லது அச்சிட கீழே உள்ள பொத்தானைத் தட்டவும்.',
      };
      return copy[lang] || copy.en;
    },

    buildUnavailableMessage: function (topic, lang) {
      const copy = {
        en:
          'Online service unavailable in prototype: "' +
          topic +
          '" cannot be submitted through EkaPaara right now because the simulated utility portal is offline.\n\nWhat you can do right now:\n• Call 1987 (CEB) or 1939 (Water Board) for urgent faults\n• Keep your account number and last bill photo ready\n• Or try our full guided demo for University Transcript, Police Clearance, or ID Renewal.',
        si:
          'මෙම පූර්වදර්ශනයේ සේවාව දැනට ලබාගත නොහැක: "' +
          topic +
          '" සඳහා අනුකරණය කළ බාහිර පද්ධතිය දැනට නොබැඳි (offline) බැවින් යොමු කළ නොහැක.\n\nඔබට කළ හැකි දේ:\n• හදිසි දෝෂ සඳහා 1987 (CEB) හෝ 1939 (ජල මණ්ඩලය) අමතන්න\n• ඔබේ ගිණුම් අංකය සහ අවසන් බිල්පත ළඟ තබාගන්න\n• නැතහොත් University Transcript පූර්ණ මඟපෙන්වීම උත්සාහ කරන්න.',
        ta:
          'இந்த முன்மாதிரியில் சேவை கிடைக்கவில்லை: "' +
          topic +
          '" க்கான உருவகப்படுத்தப்பட்ட வெளிப்புற அமைப்பு தற்போது ஆஃப்லைனில் உள்ளது.\n\nநீங்கள் செய்யக்கூடியவை:\n• அவசரப் புகார்களுக்கு 1987 (CEB) அல்லது 1939 (நீர் வாரியம்) அழைக்கவும்\n• உங்கள் கணக்கு எண் மற்றும் கடைசி பில் புகைப்படத்தைத் தயாராக வைத்திருக்கவும்\n• அல்லது University Transcript முழு வழிகாட்டலை முயற்சிக்கவும்.',
      };
      return copy[lang] || copy.en;
    },

    buildUnclearMessage: function (lang) {
      const copy = {
        en: 'I want to make sure I guide you to the right office. Could you tell me a bit more in everyday words — for example, "university transcript", "police clearance", or "NIC renewal"?',
        si: 'මට ඔබට නිවැරදි කාර්යාලයට මඟපෙන්වීමට අවශ්‍යයි. කරුණාකර සරලව තව ටිකක් පැහැදිලි කරන්න — උදාහරණයක් ලෙස "university transcript", "පොලිස් වාර්තාව", හෝ "හැඳුනුම්පත".',
        ta: 'சரியான அலுவலகத்திற்கு வழிகாட்ட விரும்புகிறேன். சற்றுத் தெளிவாகச் சொல்ல முடியுமா — எ.கா. "university transcript", "police clearance", அல்லது "NIC renewal"?',
      };
      return copy[lang] || copy.en;
    },

    buildSecondaryFlowReply: function (serviceId, lang) {
      if (serviceId === 'police') {
        const copy = {
          en: 'I can help you prepare for a Police Clearance Certificate.\n\nFirst, is this certificate for an overseas visa/migration or local employment?',
          si: 'පොලිස් නිෂ්කාශන වාර්තාව සඳහා සූදානම් වීමට මට උදව් කළ හැක.\n\nපළමුව, මෙම වාර්තාව විදේශ වීසා/සංක්‍රමණය සඳහාද නැතහොත් දේශීය රැකියාවක් සඳහාද?',
          ta: 'காவல்துறை நற்சான்றிதழுக்குத் தயாராக நான் உதவ முடியும்.\n\nமுதலில், இது வெளிநாட்டு விசா/குடியேற்றத்திற்கா அல்லது உள்ளூர் வேலைக்கா?',
        };
        return {
          text: copy[lang] || copy.en,
          quickReplies: ['Overseas visa / migration', 'Local employment', 'Switch to University transcript'],
          source: {
            title: 'Sri Lanka Police — Clearance Certificate Division (Demo Reference)',
            code: 'SLP-CLR-2026',
            officeName: 'Police Clearance Division, Olcott Mawatha, Colombo 01 (Simulated)',
            updated: 'Simulated Prototype Reference',
            summary: 'Requires original NIC, Passport copy (for overseas), and Grama Niladhari recommendation.',
          },
        };
      }
      const copy = {
        en: 'I can help you prepare for a National Identity Card (NIC) renewal.\n\nFirst, why do you need the new NIC — expired/damaged card, address/name change, or lost card?',
        si: 'ජාතික හැඳුනුම්පත (NIC) අලුත් කිරීම සඳහා මට උදව් කළ හැක.\n\nපළමුව, අලුත් හැඳුනුම්පත අවශ්‍ය හේතුව කුමක්ද — පැරණි/හානි වූ කාඩ්පතක්ද, ලිපිනය වෙනස් කිරීමටද, නැති වූ නිසාද?',
        ta: 'தேசிய அடையாள அட்டை (NIC) புதுப்பிப்புக்கு நான் உதவ முடியும்.\n\nமுதலில், புதிய NIC எதற்காகத் தேவை — பழைய/சேதமான அட்டை, முகவரி மாற்றம், அல்லது தொலைந்ததா?',
      };
      return {
        text: copy[lang] || copy.en,
        quickReplies: ['Damaged / old card', 'Address or name update', 'Switch to University transcript'],
        source: {
          title: 'Department for Registration of Persons — DRP Guideline (Demo Reference)',
          code: 'DRP-NIC-2026',
          officeName: 'DRP Head Office, Suhurupaya, Battaramulla (Simulated)',
          updated: 'Simulated Prototype Reference',
          summary: 'Submit through your Grama Niladhari or book a One-Day Service token with original Birth Certificate and studio photo receipt.',
        },
      };
    },
  };
})();
