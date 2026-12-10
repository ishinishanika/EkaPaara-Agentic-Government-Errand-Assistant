(function () {
  'use strict';
  // Smart tools: (1) read details from documents, (2) plan one trip to several offices.
  // Saved details live only in this browser (localStorage).
  // Sinhala and Tamil wording is a first draft and should be reviewed by native speakers.

  var BASE = function () { return (window.EkaPaaraApi && window.EkaPaaraApi.base) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8000' : 'https://onepath-9rc2.onrender.com'); };
  var PROFILE_KEY = 'ekapaara-profile';

  var STR = {
    en: {
      title: 'Smart tools', sub: 'Two helpers that save you trips and confusion.',
      tabs: { docs: 'Read my documents', office: 'Plan my trip', lang: 'Explain official text' },
      cards: { docs: ['Read my documents', 'Add a photo or the text of your NIC, birth certificate or passport. Check it once, then reuse it in forms.'],
        office: ['Plan my trip', 'Find the right offices, the best order to visit them, opening hours and how to get there.'],
        lang: ['Explain official text', 'Turn dense circulars, letters, or government terms into plain Sinhala, Tamil, or English.'] },
      moreTitle: 'More ways we can help',
      d: { title: 'Read details from your documents', help: 'Add a photo or type the text. You check every detail before anything is saved. Saved details stay on this device.',
        type: 'Document', auto: 'Detect automatically', nic: 'National Identity Card', birth_certificate: 'Birth certificate', passport: 'Passport',
        photo: 'Choose a photo', photoNone: 'No photo chosen', text: 'Or type or paste the text printed on the document', ph: 'For example: NIC No: 950720123V',
        samples: 'Try an example', sNic: 'NIC', sPass: 'Passport', sBirth: 'Birth certificate', read: 'Read document', reading: 'Reading…', manual: 'Type details myself',
        found: 'Check what we found', save: 'Save', checked: 'Checked', derived: 'Worked out', readS: 'Please check', typed: 'Typed by you',
        confirm: 'Confirm and save these details', nothing: 'Pick at least one detail to save.', saved: 'Saved on this device.',
        savedTitle: 'Your saved details', savedEmpty: 'Nothing saved yet. Details you confirm will appear here.', clear: 'Delete all saved details', remove: 'Remove',
        formsTitle: 'Use them in your forms', formsHelp: 'Saved details fill these forms for you. You always see them before anything is sent.',
        ready: 'ready', of: 'of', still: 'Still needed', inChat: 'You will be asked in chat', down: 'Cannot reach the OnePath server. Start the backend, or type your details yourself.',
        photoNote: 'A photo is sent to our server only to read the text, and is not kept.' },
      o: { title: 'Plan one trip for all your errands', help: 'Choose what you need to do. We pick the offices, the best order, and what to bring, once.',
        where: 'Where do you need to go?', start: 'Starting from', loc: 'Use my location', locating: 'Finding you…', locFail: 'Could not get your location. Pick a place instead.',
        time: 'Leave at', date: 'Visit date', university: 'Your university', nearest: 'Nearest', plan: 'Plan my trip', planning: 'Planning…', pick: 'Choose at least one errand.',
        stops: 'stops', km: 'km', done: 'finish about', stop: 'Stop', arrive: 'Arrive', finish: 'Finish', how: 'Getting there', hours: 'Hours', directions: 'Open directions',
        bringHere: 'Bring here', bringAll: 'Pack once for the whole trip', needed: 'needed at stops', also: 'Also near here', whole: 'Open the whole route in Maps', from: 'From',
        verify: 'Locations, opening hours and transport are demo information. Check with the office before you travel.', merged: 'errands share one stop',
        mapTitle: 'Offices near you', tap: 'Tap the map or drag the pin to set where you start.', nearestTitle: 'Nearest to you', showMap: 'Show on map', addTrip: 'Add to my trip', inTrip: 'In my trip', you: 'You start here', nearTag: 'Nearest', mapFail: 'The map could not load. Check your internet connection. The list below still works.', osmDir: 'Directions (OpenStreetMap)', routeNote: 'The dotted line shows the order of your stops. Use directions for the roads.', wait: 'Wait for opening', down: 'Cannot reach the OnePath server, so the trip cannot be planned right now.' },
      svc: { transcript: 'University transcript', police: 'Police clearance', nic: 'ID card (NIC)', utility: 'Utility bill dispute', grama_niladhari: 'Grama Niladhari certificate' },
      doc: { nic: 'NIC', fee_receipt: 'Fee receipt', photo: 'Passport-size photo', proof_of_address: 'Proof of address', birth_certificate: 'Birth certificate', bill: 'Latest bill', meter_photo: 'Photo of the meter' },
      f: { full_name: 'Full name', nic_number: 'NIC number', date_of_birth: 'Date of birth', gender: 'Gender', address: 'Address', passport_number: 'Passport number', passport_expiry: 'Passport expiry date',
        nationality: 'Nationality', place_of_birth: 'Place of birth', father_name: "Father's name", mother_name: "Mother's name", birth_certificate_number: 'Birth certificate number' },
      l: { title: 'Understand official wording in plain language', help: 'Paste an official letter, circular, or notice. We highlight hard government words and rewrite instructions simply.',
        input: 'Official text or notice', ph: 'Example: Submit a certified copy and a Grama Niladhari certificate at the shroff counter.',
        samples: 'Try an example', target: 'Explain in', explain: 'Explain simply', explaining: 'Explaining…', empty: 'Type or paste some official text first.',
        plain: 'Plain-language version', terms: 'Hard government words explained', glossaryTitle: 'Common official terms glossary',
        search: 'Filter glossary terms…', none: 'Nothing found.', sourcePhrase: 'Checked phrasebook', sourceModel: 'AI plain-language helper',
        down: 'Cannot reach the OnePath server right now. Start the backend to explain text.' },
    },
    si: {
      title: 'ස්මාර්ට් මෙවලම්', sub: 'ඔබගේ ගමන් සහ ව්‍යාකූලත්වය අඩු කරන උපකාරක තුනක්.',
      tabs: { docs: 'ලේඛන කියවන්න', office: 'ගමන සැලසුම් කරන්න', lang: 'නිල වචන පැහැදිලි කරන්න' },
      cards: { docs: ['ලේඛන කියවන්න', 'ඔබේ හැඳුනුම්පත, උප්පැන්න සහතිකය හෝ ගමන් බලපත්‍රයේ ඡායාරූපයක් හෝ අකුරු ඇතුළත් කරන්න. එක් වරක් පරීක්ෂා කර ආයෙත් ෆෝරම්වල භාවිත කරන්න.'],
        office: ['ගමන සැලසුම් කරන්න', 'නිවැරදි කාර්යාල, ඒවාට යා යුතු හොඳම අනුපිළිවෙල, වේලාවන් සහ ළඟා වන ආකාරය සොයාගන්න.'],
        lang: ['නිල වචන පැහැදිලි කරන්න', 'අපහසු රාජ්‍ය ලිපි හෝ නීති වචන සරල සිංහල, දෙමළ හෝ ඉංග්‍රීසි බවට පත් කරන්න.'] },
      moreTitle: 'අපට උදව් කළ හැකි තවත් ක්‍රම',
      d: { title: 'ඔබේ ලේඛනවලින් තොරතුරු කියවන්න', help: 'ඡායාරූපයක් එක් කරන්න හෝ අකුරු ටයිප් කරන්න. සුරැකීමට පෙර සෑම තොරතුරක්ම ඔබ පරීක්ෂා කරයි. සුරැකි තොරතුරු මෙම උපාංගයේම පවතී.',
        type: 'ලේඛනය', auto: 'ස්වයංක්‍රීයව හඳුනාගන්න', nic: 'ජාතික හැඳුනුම්පත', birth_certificate: 'උප්පැන්න සහතිකය', passport: 'ගමන් බලපත්‍රය',
        photo: 'ඡායාරූපයක් තෝරන්න', photoNone: 'ඡායාරූපයක් තෝරා නැත', text: 'නැතහොත් ලේඛනයේ මුද්‍රිත අකුරු ටයිප් කරන්න හෝ අලවන්න', ph: 'උදා: NIC No: 950720123V',
        samples: 'උදාහරණයක් උත්සාහ කරන්න', sNic: 'හැඳුනුම්පත', sPass: 'ගමන් බලපත්‍රය', sBirth: 'උප්පැන්න සහතිකය', read: 'ලේඛනය කියවන්න', reading: 'කියවමින්…', manual: 'මම ම ටයිප් කරන්නම්',
        found: 'සොයාගත් දේ පරීක්ෂා කරන්න', save: 'සුරකින්න', checked: 'පරීක්ෂා කළා', derived: 'ගණනය කළා', readS: 'කරුණාකර පරීක්ෂා කරන්න', typed: 'ඔබ ටයිප් කළා',
        confirm: 'තහවුරු කර මෙම තොරතුරු සුරකින්න', nothing: 'සුරැකීමට අවම තොරතුරක් තෝරන්න.', saved: 'මෙම උපාංගයේ සුරැකිණි.',
        savedTitle: 'ඔබේ සුරැකි තොරතුරු', savedEmpty: 'තවම කිසිවක් සුරැකී නැත. ඔබ තහවුරු කරන තොරතුරු මෙහි පෙනේ.', clear: 'සියලු සුරැකි තොරතුරු මකන්න', remove: 'ඉවත් කරන්න',
        formsTitle: 'ඔබේ ෆෝරම්වල භාවිත කරන්න', formsHelp: 'සුරැකි තොරතුරු මෙම ෆෝරම් ඔබ වෙනුවෙන් පුරවයි. යැවීමට පෙර ඔබට සැමවිටම පෙනේ.',
        ready: 'සූදානම්', of: 'න්', still: 'තවමත් අවශ්‍යයි', inChat: 'චැට් එකේදී අසනු ඇත', down: 'OnePath සේවාදායකයට සම්බන්ධ විය නොහැක. පසුබිම ආරම්භ කරන්න, නැතහොත් තොරතුරු ඔබම ටයිප් කරන්න.',
        photoNote: 'ඡායාරූපය අකුරු කියවීමට පමණක් අපගේ සේවාදායකයට යවන අතර එය තබා නොගනී.' },
      o: { title: 'ඔබේ සියලු කටයුතු සඳහා එක ගමනක් සැලසුම් කරන්න', help: 'ඔබට කළ යුතු දේ තෝරන්න. අපි කාර්යාල, හොඳම අනුපිළිවෙල සහ රැගෙන එන්නේ කුමක්ද යන්න එකවර තෝරමු.',
        where: 'ඔබට යා යුත්තේ කොහේද?', start: 'ආරම්භ කරන ස්ථානය', loc: 'මගේ ස්ථානය භාවිත කරන්න', locating: 'ඔබව සොයමින්…', locFail: 'ඔබේ ස්ථානය ලබාගත නොහැකි විය. ස්ථානයක් තෝරන්න.',
        time: 'පිටත් වන වේලාව', date: 'යන දිනය', university: 'ඔබේ විශ්වවිද්‍යාලය', nearest: 'ආසන්නතම', plan: 'ගමන සැලසුම් කරන්න', planning: 'සැලසුම් කරමින්…', pick: 'අවම වශයෙන් එක් කටයුත්තක් තෝරන්න.',
        stops: 'නැවතුම්', km: 'කි.මී.', done: 'අවසන් වීම', stop: 'නැවතුම', arrive: 'ළඟා වීම', finish: 'අවසන්', how: 'යන ආකාරය', hours: 'වේලාවන්', directions: 'මාර්ගෝපදේශය විවෘත කරන්න',
        bringHere: 'මෙහි රැගෙන එන්න', bringAll: 'මුළු ගමනටම එකවර පොදි බඳින්න', needed: 'අවශ්‍ය නැවතුම්', also: 'මෙයට ආසන්නයේ ද', whole: 'මුළු මාර්ගයම Maps හි විවෘත කරන්න', from: 'සිට',
        verify: 'ස්ථාන, විවෘත වේලාවන් සහ ප්‍රවාහන තොරතුරු ආදර්ශන තොරතුරු වේ. ගමන් කිරීමට පෙර කාර්යාලයෙන් තහවුරු කරගන්න.', merged: 'කටයුතු එක නැවතුමක් බෙදා ගනී',
        mapTitle: 'ඔබට ආසන්න කාර්යාල', tap: 'ආරම්භ ස්ථානය තැබීමට සිතියම ඔබන්න හෝ පින් එක ඇදගෙන යන්න.', nearestTitle: 'ඔබට ආසන්නතම', showMap: 'සිතියමේ පෙන්වන්න', addTrip: 'මගේ ගමනට එක් කරන්න', inTrip: 'මගේ ගමනේ ඇත', you: 'ඔබ ආරම්භ කරන්නේ මෙතැනින්', nearTag: 'ආසන්නතම', mapFail: 'සිතියම පූරණය කළ නොහැකි විය. අන්තර්ජාල සම්බන්ධතාව පරීක්ෂා කරන්න. පහත ලැයිස්තුව තවමත් ක්‍රියා කරයි.', osmDir: 'මාර්ගෝපදේශය (OpenStreetMap)', routeNote: 'තිත් රේඛාව ඔබේ නැවතුම්වල අනුපිළිවෙල පෙන්වයි. මාර්ග සඳහා මාර්ගෝපදේශය භාවිත කරන්න.', wait: 'විවෘත වන තෙක් රැඳී සිටීම', down: 'OnePath සේවාදායකයට සම්බන්ධ විය නොහැකි බැවින් දැන් ගමන සැලසුම් කළ නොහැක.' },
      svc: { transcript: 'විශ්වවිද්‍යාල ශ්‍රේණි පත්‍රිකාව', police: 'පොලිස් නිෂ්කාශනය', nic: 'හැඳුනුම්පත (NIC)', utility: 'උපයෝගිතා බිල් ආරවුල', grama_niladhari: 'ග්‍රාම නිලධාරි සහතිකය' },
      doc: { nic: 'හැඳුනුම්පත', fee_receipt: 'ගාස්තු රිසිට්පත', photo: 'ගමන් බලපත්‍ර ප්‍රමාණයේ ඡායාරූපය', proof_of_address: 'ලිපිනය තහවුරු කිරීමේ ලේඛනය', birth_certificate: 'උප්පැන්න සහතිකය', bill: 'අලුත්ම බිල්පත', meter_photo: 'මීටරයේ ඡායාරූපය' },
      f: { full_name: 'සම්පූර්ණ නම', nic_number: 'හැඳුනුම්පත් අංකය', date_of_birth: 'උපන් දිනය', gender: 'ස්ත්‍රී පුරුෂ භාවය', address: 'ලිපිනය', passport_number: 'ගමන් බලපත්‍ර අංකය', passport_expiry: 'ගමන් බලපත්‍රයේ කල් ඉකුත්වන දිනය',
        nationality: 'ජාතිකත්වය', place_of_birth: 'උපන් ස්ථානය', father_name: 'පියාගේ නම', mother_name: 'මවගේ නම', birth_certificate_number: 'උප්පැන්න සහතික අංකය' },
      l: { title: 'නිල උපදෙස් සරල භාෂාවෙන් තේරුම් ගන්න', help: 'රජයේ ලිපියක් හෝ දැන්වීමක් මෙහි අලවන්න. අපහසු වචන පැහැදිලි කර සරලව පරිවර්තනය කර දෙන්නෙමු.',
        input: 'නිල පෙළ හෝ දැන්වීම', ph: 'උදා: Submit a certified copy and a Grama Niladhari certificate.',
        samples: 'උදාහරණයක් උත්සාහ කරන්න', target: 'පැහැදිලි කරන භාෂාව', explain: 'සරලව පැහැදිලි කරන්න', explaining: 'පැහැදිලි කරමින්…', empty: 'පළමුව නිල පෙළක් ටයිප් කරන්න හෝ අලවන්න.',
        plain: 'සරල භාෂා අනුවාදය', terms: 'අපහසු රාජ්‍ය වචන පැහැදිලි කිරීම', glossaryTitle: 'පොදු නිල වචන මාලාව',
        search: 'වචන සොයන්න…', none: 'කිසිවක් හමු නොවීය.', sourcePhrase: 'පරීක්ෂා කළ වාක්‍ය මාලාව', sourceModel: 'AI සරල භාෂා සහායක',
        down: 'OnePath සේවාදායකයට සම්බන්ධ විය නොහැක.' },
    },
    ta: {
      title: 'ஸ்மார்ட் கருவிகள்', sub: 'உங்கள் பயணங்களையும் குழப்பத்தையும் குறைக்கும் மூன்று உதவியாளர்கள்.',
      tabs: { docs: 'ஆவணங்களைப் படிக்க', office: 'பயணத்தைத் திட்டமிட', lang: 'அதிகாரப்பூர்வ உரையை விளக்க' },
      cards: { docs: ['ஆவணங்களைப் படிக்க', 'உங்கள் அடையாள அட்டை, பிறப்புச் சான்றிதழ் அல்லது கடவுச்சீட்டின் புகைப்படம் அல்லது எழுத்துகளைச் சேர்க்கவும். ஒருமுறை சரிபார்த்து, படிவங்களில் மீண்டும் பயன்படுத்தவும்.'],
        office: ['பயணத்தைத் திட்டமிட', 'சரியான அலுவலகங்கள், செல்ல வேண்டிய சிறந்த வரிசை, நேரங்கள் மற்றும் செல்லும் வழியைக் கண்டறியவும்.'],
        lang: ['அதிகாரப்பூர்வ உரையை விளக்க', 'கடினமான அரச கடிதங்கள் மற்றும் சொற்களை எளிய தமிழ், சிங்களம் அல்லது ஆங்கிலத்தில் புரிந்துகொள்ளுங்கள்.'] },
      moreTitle: 'நாங்கள் உதவக்கூடிய மேலும் சில வழிகள்',
      d: { title: 'உங்கள் ஆவணங்களிலிருந்து விவரங்களைப் படிக்கவும்', help: 'புகைப்படத்தைச் சேர்க்கவும் அல்லது எழுத்துகளைத் தட்டச்சு செய்யவும். சேமிக்கும் முன் ஒவ்வொரு விவரத்தையும் நீங்கள் சரிபார்ப்பீர்கள். சேமித்த விவரங்கள் இந்தச் சாதனத்திலேயே இருக்கும்.',
        type: 'ஆவணம்', auto: 'தானாகக் கண்டறி', nic: 'தேசிய அடையாள அட்டை', birth_certificate: 'பிறப்புச் சான்றிதழ்', passport: 'கடவுச்சீட்டு',
        photo: 'புகைப்படத்தைத் தேர்ந்தெடுக்கவும்', photoNone: 'புகைப்படம் தேர்ந்தெடுக்கப்படவில்லை', text: 'அல்லது ஆவணத்தில் அச்சிடப்பட்ட எழுத்துகளைத் தட்டச்சு செய்யவும் அல்லது ஒட்டவும்', ph: 'எ.கா: NIC No: 950720123V',
        samples: 'ஓர் எடுத்துக்காட்டை முயலவும்', sNic: 'அடையாள அட்டை', sPass: 'கடவுச்சீட்டு', sBirth: 'பிறப்புச் சான்றிதழ்', read: 'ஆவணத்தைப் படிக்கவும்', reading: 'படிக்கிறது…', manual: 'நானே தட்டச்சு செய்கிறேன்',
        found: 'கண்டறிந்தவற்றைச் சரிபார்க்கவும்', save: 'சேமி', checked: 'சரிபார்க்கப்பட்டது', derived: 'கணக்கிடப்பட்டது', readS: 'தயவுசெய்து சரிபார்க்கவும்', typed: 'நீங்கள் தட்டச்சு செய்தது',
        confirm: 'உறுதிசெய்து இந்த விவரங்களைச் சேமிக்கவும்', nothing: 'சேமிக்க குறைந்தது ஒரு விவரத்தைத் தேர்ந்தெடுக்கவும்.', saved: 'இந்தச் சாதனத்தில் சேமிக்கப்பட்டது.',
        savedTitle: 'நீங்கள் சேமித்த விவரங்கள்', savedEmpty: 'இன்னும் எதுவும் சேமிக்கப்படவில்லை. நீங்கள் உறுதிசெய்யும் விவரங்கள் இங்கே தோன்றும்.', clear: 'சேமித்த அனைத்து விவரங்களையும் நீக்கு', remove: 'நீக்கு',
        formsTitle: 'உங்கள் படிவங்களில் பயன்படுத்தவும்', formsHelp: 'சேமித்த விவரங்கள் இந்தப் படிவங்களை உங்களுக்காக நிரப்பும். எதுவும் அனுப்பப்படும் முன் நீங்கள் எப்போதும் பார்க்கலாம்.',
        ready: 'தயார்', of: '/', still: 'இன்னும் தேவை', inChat: 'அரட்டையில் கேட்கப்படும்', down: 'OnePath சேவையகத்தை அடைய முடியவில்லை. பின்தளத்தைத் தொடங்கவும் அல்லது விவரங்களை நீங்களே தட்டச்சு செய்யவும்.',
        photoNote: 'புகைப்படம் எழுத்துகளைப் படிப்பதற்காக மட்டுமே எங்கள் சேவையகத்துக்கு அனுப்பப்படும்; அது சேமிக்கப்படாது.' },
      o: { title: 'உங்கள் எல்லா வேலைகளுக்கும் ஒரே பயணத்தைத் திட்டமிடுங்கள்', help: 'நீங்கள் செய்ய வேண்டியதைத் தேர்ந்தெடுக்கவும். அலுவலகங்கள், சிறந்த வரிசை, கொண்டு செல்ல வேண்டியவற்றை நாங்கள் ஒருமுறை தேர்ந்தெடுப்போம்.',
        where: 'நீங்கள் எங்கு செல்ல வேண்டும்?', start: 'தொடங்கும் இடம்', loc: 'என் இருப்பிடத்தைப் பயன்படுத்து', locating: 'உங்களைத் தேடுகிறது…', locFail: 'உங்கள் இருப்பிடத்தைப் பெற முடியவில்லை. ஓர் இடத்தைத் தேர்ந்தெடுக்கவும்.',
        time: 'புறப்படும் நேரம்', date: 'செல்லும் தேதி', university: 'உங்கள் பல்கலைக்கழகம்', nearest: 'அருகிலுள்ளது', plan: 'பயணத்தைத் திட்டமிடு', planning: 'திட்டமிடுகிறது…', pick: 'குறைந்தது ஒரு வேலையைத் தேர்ந்தெடுக்கவும்.',
        stops: 'நிறுத்தங்கள்', km: 'கி.மீ.', done: 'முடியும் நேரம்', stop: 'நிறுத்தம்', arrive: 'வருகை', finish: 'முடிவு', how: 'செல்லும் வழி', hours: 'நேரங்கள்', directions: 'வழிகாட்டலைத் திற',
        bringHere: 'இங்கு கொண்டு வாருங்கள்', bringAll: 'முழுப் பயணத்துக்கும் ஒருமுறை எடுத்துக்கொள்ளுங்கள்', needed: 'தேவையான நிறுத்தங்கள்', also: 'இதன் அருகிலும்', whole: 'முழு வழியையும் Maps இல் திற', from: 'இருந்து',
        verify: 'இடங்கள், திறந்திருக்கும் நேரங்கள், போக்குவரத்து ஆகியவை மாதிரித் தகவல்கள். பயணம் செய்யும் முன் அலுவலகத்தில் உறுதிசெய்யவும்.', merged: 'வேலைகள் ஒரே நிறுத்தத்தைப் பகிர்கின்றன',
        mwait: 'திறக்கும் வரை காத்திருப்பு', down: 'OnePath சேவையகத்தை அடைய முடியாததால் இப்போது பயணத்தைத் திட்டமிட முடியாது.' },
      svc: { transcript: 'பல்கலைக்கழக மதிப்பெண் பட்டியல்', police: 'பொலிஸ் அனுமதிச் சான்றிதழ்', nic: 'அடையாள அட்டை (NIC)', utility: 'பயன்பாட்டுக் கட்டணச் சர்ச்சை', grama_niladhari: 'கிராம சேவகர் சான்றிதழ்' },
      doc: { nic: 'அடையாள அட்டை', fee_receipt: 'கட்டண ரசீது', photo: 'கடவுச்சீட்டு அளவு புகைப்படம்', proof_of_address: 'முகவரிச் சான்று', birth_certificate: 'பிறப்புச் சான்றிதழ்', bill: 'சமீபத்திய கட்டண ரசீது', meter_photo: 'மீட்டரின் புகைப்படம்' },
      f: { full_name: 'முழுப் பெயர்', nic_number: 'அடையாள அட்டை எண்', date_of_birth: 'பிறந்த தேதி', gender: 'பாலினம்', address: 'முகவரி', passport_number: 'கடவுச்சீட்டு எண்', passport_expiry: 'கடவுச்சீட்டு காலாவதி தேதி',
        nationality: 'தேசியம்', place_of_birth: 'பிறந்த இடம்', father_name: 'தந்தையின் பெயர்', mother_name: 'தாயின் பெயர்', birth_certificate_number: 'பிறப்புச் சான்றிதழ் எண்' },
      l: { title: 'அதிகாரப்பூர்வ வழிகாட்டுதலை எளிய மொழியில் புரிந்துகொள்ளுங்கள்', help: 'அரசுக் கடிதம் அல்லது அறிவிப்பை இங்கே ஒட்டவும். கடினமான சொற்களை விளக்கி எளிமையாக மொழிபெயர்ப்போம்.',
        input: 'அதிகாரப்பூர்வ உரை அல்லது அறிவிப்பு', ph: 'எ.கா: Submit a certified copy and a Grama Niladhari certificate.',
        samples: 'ஓர் எடுத்துக்காட்டை முயலவும்', target: 'விளக்க வேண்டிய மொழி', explain: 'எளிமையாக விளக்கு', explaining: 'விளக்குகிறது…', empty: 'முதலில் அதிகாரப்பூர்வ உரையை உள்ளிடவும்.',
        plain: 'எளிய மொழி வடிவம்', terms: 'கடின அரச சொற்களின் விளக்கம்', glossaryTitle: 'பொதுவான அரச சொற்களஞ்சியம்',
        search: 'சொற்களை வடிகட்டவும்…', none: 'எதுவும் கிடைக்கவில்லை.', sourcePhrase: 'சரிபார்க்கப்பட்ட சொற்றொடர் பட்டியல்', sourceModel: 'AI எளிய மொழி உதவியாளர்',
        down: 'OnePath சேவையகத்தை அடைய முடியவில்லை.' },
    },
  };

  var SAMPLES = {
    nic: 'Full name: Kamal Perera\nNIC No: 950720123V\nAddress: 12 Lake Road, Kandy',
    passport: 'REPUBLIC OF SRI LANKA\nP<LKAPERERA<<KAMAL<SAMAN<<<<<<<<<<<<<<<<<<<<\nN1234567<7LKA9503124M3101012<<<<<<<<<<<<<<00',
    birth_certificate: "Certified copy of entry in the birth register\nRegistration No: B/1995/4455\nName of child: Kamal Saman Perera\nDate of Birth: 12 March 1995\nSex: Male\nPlace of birth: Kandy\nFather's name: Nimal Perera\nMother's name: Sita Perera",
  };
  var MANUAL_FIELDS = { nic: ['full_name', 'nic_number', 'address'], passport: ['full_name', 'passport_number', 'nationality', 'date_of_birth', 'gender', 'passport_expiry'],
    birth_certificate: ['full_name', 'date_of_birth', 'gender', 'place_of_birth', 'father_name', 'mother_name', 'birth_certificate_number'], auto: ['full_name', 'nic_number', 'address'] };
  var FORMS = { nic: ['full_name', 'nic_number', 'date_of_birth', 'gender', 'address', 'birth_certificate_number'], police: ['full_name', 'nic_number', 'passport_number', 'date_of_birth', 'address'],
    transcript: ['full_name', 'nic_number'], utility: ['full_name', 'nic_number', 'address'] };
  var CHAT_FIELDS = { nic: [], police: ['purpose'], transcript: ['university', 'graduation_year'], utility: ['account_number'] };
  var CHAT_LABEL = { purpose: { en: 'Purpose', si: 'අරමුණ', ta: 'நோக்கம்' }, university: { en: 'University', si: 'විශ්වවිද්‍යාලය', ta: 'பல்கலைக்கழகம்' },
    graduation_year: { en: 'Graduation year', si: 'උපාධි වර්ෂය', ta: 'பட்டம் பெற்ற ஆண்டு' }, account_number: { en: 'Account number', si: 'ගිණුම් අංකය', ta: 'கணக்கு எண்' } };
  var PLACE_NAMES = { 'colombo-fort': 'Colombo Fort', nugegoda: 'Nugegoda', maharagama: 'Maharagama', negombo: 'Negombo', kandy: 'Kandy', kelaniya: 'Kelaniya' };
  var SPEECH_LANG = { si: 'si-LK', ta: 'ta-LK', en: 'en-GB' };
  var TERM_SAMPLES = {
    en: ['Submit a certified copy and a Grama Niladhari certificate.', 'Fees must be paid at the shroff counter before submitting the application.', 'Incomplete applications will not be accepted.'],
    si: ['අසම්පූර්ණ අයදුම්පත් භාර නොගනී.', 'Bring the original and one photocopy.', 'Please take a token number and wait until your number is called.'],
    ta: ['முழுமையற்ற விண்ணப்பங்கள் ஏற்கப்படாது.', 'Bring the original and one photocopy.', 'Collect the document in person with your NIC.'],
  };

  var S = {
    tab: 'docs', lang: 'en', root: null,
    docs: { type: 'auto', text: '', fileName: '', image: null, loading: false, result: null, error: '', toast: '' },
    office: { picks: {}, uni: '', place: 'colombo-fort', loc: null, time: '08:30', date: '', loading: false, plan: null, error: '', catalog: null },
    langHelper: { text: '', target: 'en', loading: false, result: null, error: '', glossary: null, glossaryLang: '', filter: '' },
  };

  function T() { return STR[S.lang] || STR.en; }
  function ic(n, s) { return window.EkaIcons ? window.EkaIcons.el(n, s || 18) : document.createTextNode(''); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function btn(cls, icon, label, onClick) {
    var b = el('button', 'ek-btn ' + cls); b.type = 'button';
    if (icon) b.append(ic(icon, 18));
    if (label) b.append(document.createTextNode(label));
    if (onClick) b.addEventListener('click', onClick);
    return b;
  }
  function chip(label, pressed, onClick, icon) {
    var b = el('button', 'tl-chip'); b.type = 'button'; b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    if (icon) b.append(ic(icon, 16));
    b.append(document.createTextNode(label)); b.addEventListener('click', onClick); return b;
  }
  function field(label, control) { var w = el('label', 'tl-field'); w.append(el('span', 'tl-field__l', label), control); return w; }
  function select(options, value, onChange) {
    var s = el('select', 'tl-input');
    options.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; if (o[0] === value) op.selected = true; s.append(op); });
    s.addEventListener('change', function () { onChange(s.value); });
    return s;
  }
  function api(method, path, body, ms) {
    var ctrl = new AbortController(); var timer = setTimeout(function () { ctrl.abort(); }, ms || 8000);
    return fetch(BASE() + path, { method: method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal })
      .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { status: r.status, data: d }; }); })
      .catch(function () { return { status: 0, data: null }; })
      .then(function (v) { clearTimeout(timer); return v; });
  }
  function errText(r, fallback) {
    if (r.status === 0) return fallback;
    var d = r.data && r.data.detail;
    return typeof d === 'string' ? d : fallback;
  }

  // ---------- saved profile (this browser only) ----------
  function loadProfile() { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function saveProfile(p) { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) { /* storage blocked */ } }
  function applicantLine() {
    var p = loadProfile(); if (!p.full_name) return '';
    return p.full_name + (p.nic_number ? ' (NIC ' + p.nic_number + ')' : '');
  }
  function prefill(service) {
    var p = loadProfile(), wanted = FORMS[service] || [], form = {}, missing = [];
    wanted.forEach(function (k) { if (p[k]) form[k] = p[k]; else missing.push(k); });
    return { form: form, missing: missing, askInChat: CHAT_FIELDS[service] || [] };
  }

  // ---------- 1. documents ----------
  function docsPanel() {
    var t = T(), d = S.docs, box = el('div', 'tl-stack');
    var c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.d.title), el('p', 'tl-help', t.d.help));
    c.append(field(t.d.type, select([['auto', t.d.auto], ['nic', t.d.nic], ['birth_certificate', t.d.birth_certificate], ['passport', t.d.passport]], d.type, function (v) { d.type = v; })));
    var file = el('input', 'sr-only'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.id = 'tl-file';
    file.addEventListener('change', function () { onPhoto(file.files && file.files[0]); });
    var pick = el('label', 'ek-btn ek-btn--soft tl-file'); pick.htmlFor = 'tl-file'; pick.append(ic('scan', 18), document.createTextNode(t.d.photo));
    var row = el('div', 'tl-row'); row.append(file, pick, el('span', 'tl-muted', d.fileName || t.d.photoNone));
    c.append(row, el('p', 'tl-note', t.d.photoNote));
    var ta = el('textarea', 'tl-input tl-text'); ta.rows = 5; ta.placeholder = t.d.ph; ta.value = d.text; ta.setAttribute('aria-label', t.d.text);
    ta.addEventListener('input', function () { d.text = ta.value; });
    c.append(field(t.d.text, ta));
    var ex = el('div', 'tl-chips'); ex.append(el('span', 'tl-muted', t.d.samples + ':'));
    [['nic', t.d.sNic], ['passport', t.d.sPass], ['birth_certificate', t.d.sBirth]].forEach(function (s) {
      ex.append(chip(s[1], false, function () { d.text = SAMPLES[s[0]]; d.type = s[0]; d.image = null; d.fileName = ''; draw(); }));
    });
    c.append(ex);
    var acts = el('div', 'tl-row');
    acts.append(btn('ek-btn--primary', 'scan', d.loading ? t.d.reading : t.d.read, readDoc), btn('ek-btn--soft', null, t.d.manual, function () { startManual(); }));
    if (d.loading) acts.firstChild.disabled = true;
    c.append(acts);
    if (d.error) c.append(alertEl(d.error));
    box.append(c);
    if (d.result) box.append(resultCard());
    box.append(savedCard(), formsCard());
    return box;
  }
  function alertEl(text) { var a = el('p', 'tl-alert', text); a.setAttribute('role', 'alert'); return a; }

  function onPhoto(f) {
    var d = S.docs; if (!f) return;
    if (f.size > 6 * 1024 * 1024) { d.error = '6 MB max.'; draw(); return; }
    var r = new FileReader();
    r.onload = function () { var s = String(r.result || ''); d.image = { mime: f.type, b64: s.slice(s.indexOf(',') + 1) }; d.fileName = f.name; d.error = ''; draw(); };
    r.readAsDataURL(f);
  }
  function readDoc() {
    var d = S.docs, t = T(); d.error = ''; d.result = null;
    if (!d.text.trim() && !d.image) { d.error = t.d.ph; draw(); return; }
    d.loading = true; draw();
    api('POST', '/api/extract', { doc_type: d.type, text: d.text, image_b64: d.image ? d.image.b64 : '', mime: d.image ? d.image.mime : '' }, 30000).then(function (r) {
      d.loading = false;
      if (r.status === 200 && r.data) {
        d.result = { type: r.data.doc_type, fields: r.data.fields || {}, warnings: r.data.warnings || [], values: {}, include: {} };
        Object.keys(d.result.fields).forEach(function (k) { d.result.values[k] = d.result.fields[k].value; d.result.include[k] = true; });
      } else d.error = errText(r, t.d.down);
      draw();
    });
  }
  function startManual() {
    var d = S.docs, keys = MANUAL_FIELDS[d.type] || MANUAL_FIELDS.auto, res = { type: d.type, fields: {}, warnings: [], values: {}, include: {} };
    keys.forEach(function (k) { res.fields[k] = { value: '', status: 'typed' }; res.values[k] = ''; res.include[k] = true; });
    d.result = res; d.error = ''; draw();
  }
  function resultCard() {
    var t = T(), r = S.docs.result, c = el('section', 'tl-card tl-card--accent');
    c.append(el('h2', 'tl-h', t.d.found));
    r.warnings.forEach(function (w) { c.append(el('p', 'tl-warn', w)); });
    var keys = Object.keys(r.fields);
    if (!keys.length) c.append(el('p', 'tl-muted', t.l.none));
    keys.forEach(function (k) {
      var f = r.fields[k], row = el('div', 'tl-frow');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = r.include[k] !== false; cb.id = 'tl-inc-' + k; cb.setAttribute('aria-label', t.d.save + ': ' + (t.f[k] || k));
      cb.addEventListener('change', function () { r.include[k] = cb.checked; });
      var lab = el('label', 'tl-frow__l', t.f[k] || k); lab.htmlFor = 'tl-val-' + k;
      var inp = el('input', 'tl-input'); inp.type = 'text'; inp.id = 'tl-val-' + k; inp.value = r.values[k] || '';
      inp.addEventListener('input', function () { r.values[k] = inp.value; });
      var badge = el('span', 'tl-badge tl-badge--' + (f.status || 'read'), f.status === 'verified' ? t.d.checked : f.status === 'derived' ? t.d.derived : f.status === 'typed' ? t.d.typed : t.d.readS);
      if (f.source) badge.title = f.source;
      row.append(cb, lab, inp, badge); c.append(row);
    });
    var acts = el('div', 'tl-row');
    acts.append(btn('ek-btn--primary', 'check', t.d.confirm, confirmFields));
    c.append(acts);
    if (S.docs.toast) c.append(el('p', 'tl-ok', S.docs.toast));
    return c;
  }
  function confirmFields() {
    var t = T(), r = S.docs.result, p = loadProfile(), n = 0;
    Object.keys(r.fields).forEach(function (k) { var v = (r.values[k] || '').trim(); if (r.include[k] !== false && v) { p[k] = v; n++; } });
    if (!n) { S.docs.error = t.d.nothing; draw(); return; }
    saveProfile(p); S.docs.result = null; S.docs.error = ''; S.docs.text = ''; S.docs.image = null; S.docs.fileName = ''; S.docs.toast = t.d.saved; draw();
    setTimeout(function () { S.docs.toast = ''; }, 100);
  }
  function savedCard() {
    var t = T(), p = loadProfile(), keys = Object.keys(t.f).filter(function (k) { return p[k]; }), c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.d.savedTitle));
    if (S.docs.toast) c.append(el('p', 'tl-ok', S.docs.toast));
    if (!keys.length) { c.append(el('p', 'tl-muted', t.d.savedEmpty)); return c; }
    var list = el('dl', 'tl-kv');
    keys.forEach(function (k) {
      var dd = el('dd', 'tl-kv__v'); dd.append(el('span', '', p[k]));
      var rm = el('button', 'tl-icon-btn'); rm.type = 'button'; rm.setAttribute('aria-label', t.d.remove + ': ' + t.f[k]); rm.title = t.d.remove; rm.append(ic('trash', 16));
      rm.addEventListener('click', function () { var q = loadProfile(); delete q[k]; saveProfile(q); draw(); });
      dd.append(rm); list.append(el('dt', '', t.f[k]), dd);
    });
    c.append(list, btn('ek-btn--soft ek-btn--sm', 'trash', t.d.clear, function () { saveProfile({}); draw(); }));
    return c;
  }
  function formsCard() {
    var t = T(), c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.d.formsTitle), el('p', 'tl-help', t.d.formsHelp));
    Object.keys(FORMS).forEach(function (svc) {
      var pf = prefill(svc), total = FORMS[svc].length, got = total - pf.missing.length;
      var det = el('details', 'tl-form'), sum = el('summary', '');
      sum.append(el('span', 'tl-form__n', t.svc[svc]), el('span', 'tl-badge tl-badge--' + (got === total ? 'verified' : 'read'), got + ' ' + t.d.of + ' ' + total + ' ' + t.d.ready));
      det.append(sum);
      var ul = el('ul', 'tl-fl'), p = loadProfile();
      FORMS[svc].forEach(function (k) { var li = el('li', pf.form[k] ? 'tl-fl__ok' : 'tl-fl__no'); li.append(ic(pf.form[k] ? 'check' : 'close', 14), el('span', '', (t.f[k] || k) + (pf.form[k] ? ': ' + p[k] : ' (' + t.d.still + ')'))); ul.append(li); });
      pf.askInChat.forEach(function (k) { var li = el('li', 'tl-fl__chat'); li.append(ic('ask', 14), el('span', '', (CHAT_LABEL[k][S.lang] || CHAT_LABEL[k].en) + ' (' + t.d.inChat + ')')); ul.append(li); });
      det.append(ul); c.append(det);
    });
    return c;
  }

  // ---------- 2. offices & trip ----------
  var SVC_KEYS = ['transcript', 'police', 'nic', 'utility', 'grama_niladhari'];
  var SVC_ICON = { transcript: 'graduation', police: 'shield', nic: 'idcard', utility: 'bolt', grama_niladhari: 'file' };
  var PLACE_COORDS = { 'colombo-fort': [6.9344, 79.8428], nugegoda: [6.8649, 79.8997], maharagama: [6.848, 79.9265], negombo: [7.2083, 79.8358], kandy: [7.2906, 80.6337], kelaniya: [6.9553, 79.922] };
  var MAP = { holder: null, map: null, layer: null, failed: false, loadP: null };
  var LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';

  function loadLeaflet() {
    if (window.L) return Promise.resolve(true);
    if (MAP.loadP) return MAP.loadP;
    MAP.loadP = new Promise(function (resolve) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.css'; document.head.appendChild(css);
      var sc = document.createElement('script'); sc.src = LEAFLET + 'leaflet.js';
      sc.onload = function () { resolve(!!window.L); }; sc.onerror = function () { resolve(false); };
      document.head.appendChild(sc);
    });
    return MAP.loadP;
  }
  function ensureMap() {
    if (MAP.map) return Promise.resolve(true);
    if (MAP.failed) return Promise.resolve(false);
    return loadLeaflet().then(function (ok) {
      if (!ok) { MAP.failed = true; if (S.tab === 'office') draw(); return false; }
      if (MAP.map) return true;
      var L = window.L; if (!MAP.holder) MAP.holder = el('div', 'tl-leaflet');
      MAP.map = L.map(MAP.holder, { scrollWheelZoom: false }).setView([7.2, 80.2], 8);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors' }).addTo(MAP.map);
      MAP.layer = L.layerGroup().addTo(MAP.map);
      MAP.map.on('click', function (e) { setStart(e.latlng.lat, e.latlng.lng); });
      return true;
    });
  }
  function startPoint() {
    var o = S.office; if (o.loc) return [o.loc.lat, o.loc.lng];
    var pi = o.catalog && o.catalog.info && o.catalog.info[o.place];
    return pi ? [pi.lat, pi.lng] : (PLACE_COORDS[o.place] || PLACE_COORDS['colombo-fort']);
  }
  function loadCatalog() {
    var o = S.office; if (o.catalog) return;
    o.catalog = { unis: [], places: Object.keys(PLACE_NAMES), info: null };
    api('GET', '/api/offices?service=transcript').then(function (r) {
      if (r.status === 200 && r.data) {
        o.catalog.unis = r.data.offices.map(function (x) { return [x.id, x.university || x.short]; });
        o.catalog.places = Object.keys(r.data.places); o.catalog.info = r.data.places;
        if (S.tab === 'office') draw();
      }
    });
  }
  function fetchOffices() {
    var o = S.office, p = startPoint(); o.fetching = true;
    api('GET', '/api/offices?lat=' + p[0].toFixed(5) + '&lng=' + p[1].toFixed(5)).then(function (r) {
      o.fetching = false;
      if (r.status === 200 && r.data) { o.offices = r.data.offices; o.offErr = ''; } else o.offErr = errText(r, T().o.down);
      if (S.tab === 'office') draw();
    });
  }
  function setStart(lat, lng) {
    var o = S.office; o.loc = { lat: lat, lng: lng }; o.plan = null; o.offices = null; o.fit = true; draw();
  }
  function services() { var picked = SVC_KEYS.filter(function (k) { return S.office.picks[k]; }); return picked.length ? picked : SVC_KEYS; }
  function computeNear() {
    var o = S.office; if (!o.offices) return [];
    return services().map(function (s) {
      var best = null;
      o.offices.forEach(function (x) { if (x.services.indexOf(s) >= 0 && (!best || x.distance_km < best.distance_km)) best = x; });
      if (s === 'transcript' && o.uni) best = o.offices.filter(function (x) { return x.id === o.uni; })[0] || best;
      return best ? { service: s, office: best } : null;
    }).filter(Boolean).sort(function (a, b) { return a.office.distance_km - b.office.distance_km; });
  }
  function osmDir(x) {
    var sp = startPoint();
    return 'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=' + sp[0].toFixed(5) + '%2C' + sp[1].toFixed(5) + '%3B' + x.lat + '%2C' + x.lng;
  }
  function popupFor(x, isNear) {
    var t = T(), o = S.office, d = el('div', 'tl-pop'), svc = x.services[0];
    d.append(el('strong', '', x.name), el('p', 'tl-pop__s', x.services.map(function (s) { return t.svc[s]; }).join(', ') + ' · ' + x.distance_km + ' ' + t.o.km), el('p', 'tl-pop__s', x.address));
    if (isNear) d.append(el('span', 'tl-tag', t.o.nearTag));
    var a = el('a', 'tl-pop__a', t.o.osmDir); a.href = osmDir(x); a.target = '_blank'; a.rel = 'noopener noreferrer'; d.append(a);
    var inTrip = !!o.picks[svc] && (svc !== 'transcript' || !o.uni || o.uni === x.id);
    d.append(btn(inTrip ? 'ek-btn--soft ek-btn--sm' : 'ek-btn--primary ek-btn--sm', inTrip ? 'check' : null, inTrip ? t.o.inTrip : t.o.addTrip, function () {
      o.picks[svc] = true; if (svc === 'transcript') o.uni = x.id; o.plan = null; MAP.map.closePopup(); draw();
    }));
    return d;
  }
  function renderMap() {
    var o = S.office, t = T(); if (!MAP.map || !o.offices || !window.L) return;
    var L = window.L, sp = startPoint(), near = computeNear(), nearIds = {}, svcs = services(), stopIdx = {}, pts = [sp];
    near.forEach(function (n) { nearIds[n.office.id] = true; });
    if (o.plan) o.plan.stops.forEach(function (s) { stopIdx[s.id] = s.order; });
    MAP.layer.clearLayers(); MAP.markers = {};
    var ico = function (n, sz) { return window.EkaIcons ? window.EkaIcons.svg(n, sz) : ''; };
    o.offices.forEach(function (x) {
      if (!x.services.some(function (s) { return svcs.indexOf(s) >= 0; })) return;
      var order = stopIdx[x.id], isNear = !!nearIds[x.id], kind = order ? 'stop' : isNear ? 'near' : 'office', size = kind === 'office' ? 32 : 44;
      var inner = order ? '<b>' + order + '</b>' : ico(SVC_ICON[x.services[0]] || 'file', kind === 'office' ? 16 : 22);
      var m = L.marker([x.lat, x.lng], { icon: L.divIcon({ className: 'tl-pinwrap', html: '<div class="tl-pin tl-pin--' + kind + '">' + inner + '</div>', iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] }), title: x.name, riseOnHover: true }).addTo(MAP.layer);
      m.bindPopup(popupFor(x, !!near[0] && near[0].office.id === x.id), { maxWidth: 260 });
      if (isNear && !order) m.bindTooltip((near[0] && near[0].office.id === x.id ? t.o.nearTag + ' · ' : '') + x.distance_km + ' ' + t.o.km, { permanent: true, direction: 'top', offset: [0, -22], className: 'tl-tip' });
      MAP.markers[x.id] = m; if (isNear || order) pts.push([x.lat, x.lng]);
    });
    var me = L.marker(sp, { draggable: true, title: t.o.you, zIndexOffset: 1000, icon: L.divIcon({ className: 'tl-pinwrap', html: '<div class="tl-pin tl-pin--me">' + ico('locate', 20) + '</div>', iconSize: [38, 38], iconAnchor: [19, 19] }) }).addTo(MAP.layer);
    me.bindTooltip(t.o.you, { direction: 'bottom', offset: [0, 18] });
    me.on('dragend', function () { var ll = me.getLatLng(); setStart(ll.lat, ll.lng); });
    if (o.plan) L.polyline([sp].concat(o.plan.stops.map(function (s) { return [s.lat, s.lng]; })), { color: '#FFB627', weight: 5, opacity: 0.95, dashArray: '2 10', lineCap: 'round' }).addTo(MAP.layer);
    if (o.fit) { o.fit = false; MAP.map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 14 }); }
  }
  function focusOffice(id) {
    var m = MAP.markers[id]; if (!m || !MAP.map) return;
    MAP.holder.scrollIntoView({ behavior: 'smooth', block: 'center' });
    MAP.map.flyTo(m.getLatLng(), 14, { duration: 0.8 }); setTimeout(function () { m.openPopup(); }, 900);
  }
  function mapCard() {
    var t = T(), o = S.office, c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.o.mapTitle), el('p', 'tl-help', t.o.tap));
    if (MAP.failed) c.append(alertEl(t.o.mapFail));
    else { if (!MAP.holder) MAP.holder = el('div', 'tl-leaflet'); MAP.holder.setAttribute('role', 'application'); MAP.holder.setAttribute('aria-label', t.o.mapTitle); c.append(MAP.holder); }
    if (o.offErr) c.append(alertEl(o.offErr));
    var near = computeNear();
    if (near.length) {
      c.append(el('h3', 'tl-h3', t.o.nearestTitle));
      var ul = el('ul', 'tl-near');
      near.forEach(function (n, i) {
        var li = el('li', 'tl-near__row' + (i === 0 ? ' tl-near__row--first' : '')), ic1 = el('span', 'tl-near__ic'); ic1.append(ic(SVC_ICON[n.service], 20));
        var body = el('div', 'tl-near__b'); body.append(el('strong', '', t.svc[n.service]), el('span', 'tl-muted', n.office.short + ' · ' + n.office.distance_km + ' ' + t.o.km));
        li.append(ic1, body);
        if (i === 0) li.append(el('span', 'tl-tag', t.o.nearTag));
        var acts = el('div', 'tl-near__a');
        if (!MAP.failed) acts.append(btn('ek-btn--soft ek-btn--sm', 'pin', t.o.showMap, function () { focusOffice(n.office.id); }));
        var d = el('a', 'ek-btn ek-btn--soft ek-btn--sm tl-link'); d.href = osmDir(n.office); d.target = '_blank'; d.rel = 'noopener noreferrer'; d.append(ic('map', 16), document.createTextNode(t.o.osmDir));
        acts.append(d); li.append(acts); ul.append(li);
      });
      c.append(ul);
    }
    return c;
  }

  function officePanel() {
    loadCatalog();
    var t = T(), o = S.office, box = el('div', 'tl-stack'), c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.o.title), el('p', 'tl-help', t.o.help), el('h3', 'tl-h3', t.o.where));
    var chips = el('div', 'tl-chips');
    SVC_KEYS.forEach(function (s) {
      chips.append(chip(t.svc[s], !!o.picks[s], function () { o.picks[s] = !o.picks[s]; o.plan = null; draw(); }, o.picks[s] ? 'check' : null));
    });
    c.append(chips);
    if (o.picks.transcript && o.catalog.unis.length) {
      c.append(field(t.o.university, select([['', t.o.nearest]].concat(o.catalog.unis), o.uni, function (v) { o.uni = v; o.plan = null; draw(); })));
    }
    var places = o.catalog.places.map(function (k) { return [k, PLACE_NAMES[k] || k]; });
    if (o.loc) places.unshift(['__loc', t.o.you]);
    var grid = el('div', 'tl-grid');
    var startSel = select(places, o.loc ? '__loc' : o.place, function (v) { if (v === '__loc') return; o.place = v; o.loc = null; o.plan = null; o.offices = null; o.fit = true; draw(); });
    var loc = btn('ek-btn--soft ek-btn--sm', 'locate', t.o.loc, useLocation);
    var tm = el('input', 'tl-input'); tm.type = 'time'; tm.value = o.time; tm.addEventListener('input', function () { o.time = tm.value; });
    var dt = el('input', 'tl-input'); dt.type = 'date'; dt.value = o.date; dt.addEventListener('input', function () { o.date = dt.value; });
    grid.append(field(t.o.start, startSel), field(t.o.time, tm), field(t.o.date, dt));
    c.append(grid, loc);
    var acts = el('div', 'tl-row'), go = btn('ek-btn--primary', 'map', o.loading ? t.o.planning : t.o.plan, planTrip); if (o.loading) go.disabled = true;
    acts.append(go); c.append(acts);
    if (o.error) c.append(alertEl(o.error));
    box.append(c, mapCard());
    if (o.plan) box.append(planView(o.plan));
    if (!o.offices && !o.fetching) { if (o.fit === undefined) o.fit = true; fetchOffices(); }
    ensureMap().then(function (ok) { if (ok && S.tab === 'office' && MAP.map) { MAP.map.invalidateSize(); renderMap(); } });
    return box;
  }
  function useLocation() {
    var o = S.office, t = T();
    if (!navigator.geolocation) { o.error = t.o.locFail; draw(); return; }
    o.error = t.o.locating; draw();
    navigator.geolocation.getCurrentPosition(function (p) { o.error = ''; setStart(p.coords.latitude, p.coords.longitude); },
      function () { o.error = t.o.locFail; draw(); }, { timeout: 8000, maximumAge: 60000 });
  }
  function planTrip() {
    var o = S.office, t = T(), stops = [];
    Object.keys(o.picks).forEach(function (s) { if (o.picks[s]) stops.push(s === 'transcript' && o.uni ? { service: s, office_id: o.uni } : { service: s }); });
    if (!stops.length) { o.error = t.o.pick; o.plan = null; draw(); return; }
    o.error = ''; o.loading = true; draw();
    api('POST', '/api/trip/plan', { stops: stops, start: o.loc ? o.loc : { place: o.place }, start_time: o.time || '08:30', date: o.date || null }).then(function (r) {
      o.loading = false;
      if (r.status === 200 && r.data) { o.plan = r.data; o.error = ''; o.fit = true; } else { o.plan = null; o.error = errText(r, t.o.down); }
      draw();
    });
  }
  function fmtDur(m) { var h = Math.floor(m / 60), mm = m % 60; return (h ? h + ' h ' : '') + mm + ' min'; }
  function mapSvg(plan) {
    var NS = 'http://www.w3.org/2000/svg', W = 340, H = 200, PX = 78, PY = 42;
    var pts = [{ lat: plan.start.lat, lng: plan.start.lng, n: 0 }].concat(plan.stops.map(function (s) { return { lat: s.lat, lng: s.lng, n: s.order, name: s.short }; }));
    var la = pts.map(function (p) { return p.lat; }), ln = pts.map(function (p) { return p.lng; });
    var minLa = Math.min.apply(null, la), maxLa = Math.max.apply(null, la), minLn = Math.min.apply(null, ln), maxLn = Math.max.apply(null, ln);
    var spanLa = Math.max(maxLa - minLa, 0.02), spanLn = Math.max(maxLn - minLn, 0.02);
    var k = Math.min((W - 2 * PX) / spanLn, (H - 2 * PY) / spanLa);
    var ox = (W - spanLn * k) / 2, oy = (H - spanLa * k) / 2;
    pts.forEach(function (p) { p.x = ox + (p.lng - minLn) * k; p.y = oy + (maxLa - p.lat) * k; });
    function s(tag, a) { var n = document.createElementNS(NS, tag); Object.keys(a || {}).forEach(function (x) { n.setAttribute(x, a[x]); }); return n; }
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tl-map', role: 'img', 'aria-label': 'Route map' });
    svg.append(s('rect', { width: W, height: H, rx: 16, class: 'tl-map__bg' }));
    svg.append(s('polyline', { points: pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' '), class: 'tl-map__route' }));
    pts.forEach(function (p) {
      var g = s('g', { class: p.n ? 'tl-map__stop' : 'tl-map__start' });
      g.append(s('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: p.n ? 11 : 7 }));
      if (p.n) { var tx = s('text', { x: p.x.toFixed(1), y: (p.y + 4).toFixed(1), 'text-anchor': 'middle' }); tx.textContent = String(p.n); g.append(tx); }
      var anchor = p.x < 70 ? 'start' : p.x > W - 70 ? 'end' : 'middle', lx = anchor === 'start' ? p.x - 10 : anchor === 'end' ? p.x + 10 : p.x;
      var crowded = !p.n && pts.some(function (q) { return q.n && Math.hypot(q.x - p.x, q.y - p.y) < 44; });
      if (!crowded) {
        var ly = p.n ? (p.n % 2 ? p.y + 25 : p.y - 17) : p.y - 14;
        var lb = s('text', { x: lx.toFixed(1), y: ly.toFixed(1), 'text-anchor': anchor, class: 'tl-map__lb' }); lb.textContent = p.n ? p.name : plan.start.label; g.append(lb);
      }
      svg.append(g);
    });
    return svg;
  }
  function planView(plan) {
    var t = T(), box = el('div', 'tl-stack');
    var sum = el('section', 'tl-card tl-card--accent');
    sum.append(el('h2', 'tl-h', plan.stops.length + ' ' + t.o.stops + ' · ' + plan.total_km + ' ' + t.o.km + ' · ' + fmtDur(plan.total_minutes)),
      el('p', 'tl-help', plan.date + ' · ' + plan.start.time + ' → ' + t.o.done + ' ' + plan.finish));
    plan.warnings.forEach(function (w) { sum.append(el('p', 'tl-warn', w)); });
    if (MAP.failed || !MAP.map) sum.append(mapSvg(plan)); else sum.append(el('p', 'tl-note', t.o.routeNote));
    var a = el('a', 'ek-btn ek-btn--soft tl-link'); a.href = plan.route_url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(ic('map', 18), document.createTextNode(t.o.whole));
    sum.append(a); box.append(sum);
    plan.stops.forEach(function (s) {
      var c = el('section', 'tl-card tl-stop'), head = el('div', 'tl-stop__h'), num = el('span', 'tl-stop__n', String(s.order));
      var ttl = el('div', ''); ttl.append(el('h3', 'tl-h3', s.name), el('p', 'tl-muted', s.service_names.join(', ') + ' · ' + s.address));
      head.append(num, ttl); c.append(head);
      var tm = el('p', 'tl-times'); tm.append(ic('clock', 16), document.createTextNode(' ' + t.o.arrive + ' ' + s.arrive + ' · ' + t.o.finish + ' ' + s.leave + (s.wait_minutes ? ' · ' + t.o.wait + ' (' + s.wait_minutes + ' min)' : '')));
      c.append(tm);
      var lg = el('p', 'tl-leg'); lg.append(ic('pin', 16), document.createTextNode(' ' + t.o.from + ' ' + s.leg.from + ': ' + s.leg.distance_km + ' ' + t.o.km + ' · ' + fmtDur(s.leg.minutes) + ' · ' + s.leg.how)); c.append(lg);
      var tl = el('ul', 'tl-tr'); s.transport.forEach(function (x) { var li = el('li'); li.append(ic(x.mode === 'train' ? 'train' : 'bus', 16), el('span', '', x.text)); tl.append(li); });
      c.append(el('h4', 'tl-h4', t.o.how), tl, el('p', 'tl-muted', t.o.hours + ': ' + s.hours));
      var bc = el('div', 'tl-chips'); s.bring.forEach(function (d) { bc.append(el('span', 'tl-tag', t.doc[d] || d.replace(/_/g, ' '))); });
      c.append(el('h4', 'tl-h4', t.o.bringHere), bc);
      if (s.nearby_services && s.nearby_services.length) {
        var nb = el('p', 'tl-muted'); nb.textContent = t.o.also + ': ' + s.nearby_services.slice(0, 3).map(function (n) { return n.short + ' (' + n.distance_km + ' ' + t.o.km + ')'; }).join(', '); c.append(nb);
      }
      var d = el('a', 'ek-btn ek-btn--soft ek-btn--sm tl-link'); d.href = s.maps_url; d.target = '_blank'; d.rel = 'noopener noreferrer'; d.append(ic('map', 16), document.createTextNode(t.o.directions));
      c.append(d); box.append(c);
    });
    var all = el('section', 'tl-card'); all.append(el('h3', 'tl-h3', t.o.bringAll));
    var ul = el('ul', 'tl-fl');
    plan.bring.forEach(function (b) { var li = el('li', 'tl-fl__ok'); li.append(ic('check', 14), el('span', '', (t.doc[b.doc] || b.doc.replace(/_/g, ' ')) + (b.stops.length > 1 ? ' — ' + t.o.needed + ' ' + b.stops.join(', ') : ''))); ul.append(li); });
    all.append(ul, el('p', 'tl-note', t.o.verify)); box.append(all);
    return box;
  }

  // ---------- 3. plain-language assistant ----------
  function loadGlossary(target) {
    var lh = S.langHelper;
    if (lh.glossaryLang === target && lh.glossary) return;
    lh.glossaryLang = target;
    api('GET', '/api/assist/glossary?lang=' + encodeURIComponent(target)).then(function (r) {
      if (r.status === 200 && r.data && r.data.terms) {
        lh.glossary = r.data.terms;
        if (S.tab === 'lang') draw();
      }
    });
  }

  function explainText() {
    var lh = S.langHelper, t = T();
    lh.error = '';
    if (!lh.text.trim()) { lh.error = t.l.empty; lh.result = null; draw(); return; }
    lh.loading = true; lh.result = null; draw();
    api('POST', '/api/assist/explain', { text: lh.text, target: lh.target }, 15000).then(function (r) {
      lh.loading = false;
      if (r.status === 200 && r.data) { lh.result = r.data; }
      else { lh.error = errText(r, t.l.down); }
      draw();
    });
  }

  function langPanel() {
    var t = T(), lh = S.langHelper, box = el('div', 'tl-stack');
    if (!lh.glossaryLang) lh.target = S.lang;
    loadGlossary(lh.target);

    var c = el('section', 'tl-card');
    c.append(el('h2', 'tl-h', t.l.title), el('p', 'tl-help', t.l.help));
    var ta = el('textarea', 'tl-input tl-text'); ta.rows = 4; ta.placeholder = t.l.ph; ta.value = lh.text; ta.setAttribute('aria-label', t.l.input);
    ta.addEventListener('input', function () { lh.text = ta.value; });
    c.append(field(t.l.input, ta));

    var ex = el('div', 'tl-chips'); ex.append(el('span', 'tl-muted', t.l.samples + ':'));
    (TERM_SAMPLES[S.lang] || TERM_SAMPLES.en).forEach(function (sample) {
      ex.append(chip(sample.length > 44 ? sample.slice(0, 44) + '…' : sample, false, function () { lh.text = sample; explainText(); }));
    });
    c.append(ex);

    var seg = el('div', 'tl-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t.l.target);
    [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']].forEach(function (opt) {
      var b = el('button', 'tl-seg__b', opt[1]); b.type = 'button';
      b.setAttribute('aria-pressed', lh.target === opt[0] ? 'true' : 'false');
      b.addEventListener('click', function () { lh.target = opt[0]; lh.glossary = null; lh.glossaryLang = ''; draw(); });
      seg.append(b);
    });
    var go = btn('ek-btn--primary', 'translate', lh.loading ? t.l.explaining : t.l.explain, explainText);
    if (lh.loading) go.disabled = true;
    var row = el('div', 'tl-row'); row.append(el('span', 'tl-field__l', t.l.target + ':'), seg, go);
    c.append(row);
    if (lh.error) c.append(alertEl(lh.error));
    box.append(c);

    if (lh.result) {
      var r = lh.result, out = el('section', 'tl-card tl-card--accent tl-out');
      if (r.translation) {
        var res = el('div', 'tl-res');
        res.append(el('span', 'tl-tag', r.translation_source === 'phrasebook' ? t.l.sourcePhrase : t.l.sourceModel),
          el('h3', 'tl-h3', t.l.plain), el('p', 'tl-res__t', r.translation));
        out.append(res);
      } else if (r.note) {
        out.append(el('p', 'tl-warn', r.note));
      }
      if (r.terms && r.terms.length) {
        out.append(el('h3', 'tl-h3', t.l.terms));
        r.terms.forEach(function (term) {
          var card = el('div', 'tl-term');
          card.append(el('strong', '', term.term[lh.target] || term.term.en), el('p', '', term.explanation));
          out.append(card);
        });
      }
      box.append(out);
    }

    var gl = el('section', 'tl-card');
    gl.append(el('h3', 'tl-h3', t.l.glossaryTitle));
    var f = el('input', 'tl-input'); f.type = 'search'; f.placeholder = t.l.search; f.value = lh.filter;
    f.setAttribute('aria-label', t.l.search);
    f.addEventListener('input', function () { lh.filter = f.value; renderGlossaryList(); });
    var gList = el('div', 'tl-stack'); gList.id = 'tl-glossary-list';
    function renderGlossaryList() {
      gList.textContent = '';
      var q = (lh.filter || '').trim().toLowerCase();
      var items = (lh.glossary || []).filter(function (g) {
        if (!q) return true;
        var hay = [g.term.en, g.term.si, g.term.ta, g.explanation].join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
      if (!items.length) { gList.append(el('p', 'tl-muted', t.l.none)); return; }
      items.forEach(function (g) {
        var item = el('div', 'tl-term');
        item.append(el('strong', '', (g.term[lh.target] || g.term.en) + (lh.target !== 'en' ? ' (' + g.term.en + ')' : '')), el('p', '', g.explanation));
        gList.append(item);
      });
    }
    renderGlossaryList();
    gl.append(f, gList);
    box.append(gl);
    return box;
  }

  // ---------- shell ----------
  function draw() {
    var root = S.root; if (!root) return;
    var t = T(); root.textContent = '';
    var head = el('div', 'tl-head'); head.append(el('h1', 'tl-title', t.title), el('p', 'tl-help', t.sub));
    var tabs = el('div', 'tl-tabs'); tabs.setAttribute('role', 'tablist');
    [['docs', 'scan'], ['office', 'map'], ['lang', 'translate']].forEach(function (x) {
      var b = el('button', 'tl-tab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', S.tab === x[0] ? 'true' : 'false');
      b.append(ic(x[1], 18), document.createTextNode(t.tabs[x[0]]));
      b.addEventListener('click', function () { if (S.tab !== x[0]) { S.tab = x[0]; draw(); } });
      tabs.append(b);
    });
    root.append(head, tabs);
    var panel = S.tab === 'docs' ? docsPanel() : S.tab === 'office' ? officePanel() : langPanel();
    panel.setAttribute('role', 'tabpanel'); root.append(panel);
  }

  window.EkaTools = {
    view: function (opts) {
      opts = opts || {};
      if (S.lang !== opts.lang) { S.lang = opts.lang || 'en'; }
      if (opts.tab) S.tab = opts.tab;
      S.root = el('div', 'tl-root'); draw(); return S.root;
    },
    setTab: function (tab) { S.tab = tab; },
    strings: function (lang) { return STR[lang] || STR.en; },
    profile: loadProfile, applicantLine: applicantLine, prefill: prefill,
  };
})();
