(function () {
  'use strict';
  // Citizen accounts: log in, sign up, profile. The server checks every field again; the rules here only give faster feedback.
  // Sinhala and Tamil wording is a first draft and should be reviewed by native speakers.

  var BASE = function () { return (window.EkaPaaraApi && window.EkaPaaraApi.base) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8000' : 'https://onepath-9rc2.onrender.com'); };
  var TK = 'ekapaara-token', UK = 'ekapaara-user';
  var listeners = [];

  var STR = {
    en: {
      login: 'Log in', signup: 'Create account', logout: 'Log out', account: 'My account',
      pass: 'Account pass', holder: 'Holder', mobile: 'Mobile', idno: 'ID', yourName: 'Your name', stamps: ['Name', 'Contact', 'Password', 'Agreed'], stampHint: 'Fill the stamps to get your pass.', ready: 'Pass ready',
      sideTitle: 'One account for every errand', sideSub: 'Keep your details and requests together, and hear from the officer quickly.',
      pts: ['Your details are filled in for you next time', 'Officers can message you about a document problem', 'Track every request in one place'],
      loginTitle: 'Welcome back', loginSub: 'Log in to continue your requests.', signupTitle: 'Create your account', signupSub: 'It takes about a minute. You only need a mobile number and an email.',
      name: 'Full name', email: 'Email address', phone: 'Mobile number', nic: 'National ID (optional)', password: 'Password', confirm: 'Confirm password',
      namePh: 'As on your ID', phonePh: '077 123 4567', nicPh: '950720123V or 199507201234', pwPh: 'At least 8 characters',
      show: 'Show password', hide: 'Hide password', nicHelp: 'Used only to fill your forms. You can add it later.',
      terms: 'I agree that OnePath may use my details to prepare my requests.', submitLogin: 'Log in', submitSignup: 'Create account', wait: 'Please wait…',
      haveNo: 'New to OnePath?', haveYes: 'Already have an account?', switchSignup: 'Create an account', switchLogin: 'Log in',
      strength: ['Too short', 'Weak', 'Okay', 'Strong'], rules: ['8 or more characters', 'A capital letter', 'A small letter', 'A number'],
      fixBelow: 'Please fix the highlighted fields.', welcome: 'Welcome', hi: 'Hello', since: 'Signed in', profile: 'Your details', signedOutDone: 'You are logged out.',
      secure: 'Your password is stored as a one-way hash. We never see it.',
      e: { required: 'This field is required.', name_length: 'Enter 2 to 60 characters.', name_chars: 'Use letters, spaces, dots, apostrophes and hyphens only.',
        email_invalid: 'Enter a valid email, like name@example.com.', email_taken: 'An account with this email already exists. Try logging in.',
        phone_invalid: 'Enter a Sri Lankan mobile number, like 077 123 4567.', nic_invalid: 'This is not a valid NIC number. Check it and try again.',
        password_short: 'Use at least 8 characters.', password_long: 'Use 128 characters or fewer.', password_weak: 'Add a capital letter, a small letter and a number.',
        password_common: 'That password is too common. Pick something harder to guess.', password_has_email: 'Do not use your email name in the password.',
        match: 'The passwords do not match.', terms_required: 'Please accept to continue.', credentials: 'Email or password is not correct.',
        locked: 'Too many tries. Please wait a few minutes and try again.', network: 'Cannot reach the OnePath server. Check your connection and try again.' },
    },
    si: {
      login: 'පිවිසෙන්න', signup: 'ගිණුමක් සාදන්න', logout: 'ඉවත් වන්න', account: 'මගේ ගිණුම',
      pass: 'ගිණුම් පාස්', holder: 'හිමිකරු', mobile: 'ජංගම', idno: 'හැඳුනුම්', yourName: 'ඔබේ නම', stamps: ['නම', 'සම්බන්ධතා', 'මුරපදය', 'එකඟතාව'], stampHint: 'මුද්දර පුරවා ඔබේ පාස් ලබාගන්න.', ready: 'පාස් සූදානම්',
      sideTitle: 'සියලු කටයුතු සඳහා එක ගිණුමක්', sideSub: 'ඔබේ තොරතුරු සහ ඉල්ලීම් එක තැනක තබා, නිලධාරියාගෙන් ඉක්මනින් දැනුම් ලබාගන්න.',
      pts: ['ඊළඟ වතාවේ ඔබේ තොරතුරු ස්වයංක්‍රීයව පිරේ', 'ලේඛන ගැටලුවක් ගැන නිලධාරීන්ට පණිවිඩ කළ හැක', 'සියලු ඉල්ලීම් එක තැනකින් බලන්න'],
      loginTitle: 'නැවත සාදරයෙන් පිළිගනිමු', loginSub: 'ඔබේ ඉල්ලීම් දිගටම කරගෙන යාමට පිවිසෙන්න.', signupTitle: 'ඔබේ ගිණුම සාදන්න', signupSub: 'විනාඩියක් පමණ ගත වේ. ඔබට අවශ්‍ය වන්නේ ජංගම අංකයක් සහ ඊමේල් ලිපිනයක් පමණි.',
      name: 'සම්පූර්ණ නම', email: 'ඊමේල් ලිපිනය', phone: 'ජංගම දුරකථන අංකය', nic: 'ජාතික හැඳුනුම්පත (අත්‍යවශ්‍ය නොවේ)', password: 'මුරපදය', confirm: 'මුරපදය තහවුරු කරන්න',
      namePh: 'හැඳුනුම්පතේ ඇති පරිදි', phonePh: '077 123 4567', nicPh: '950720123V හෝ 199507201234', pwPh: 'අවම අක්ෂර 8ක්',
      show: 'මුරපදය පෙන්වන්න', hide: 'මුරපදය සඟවන්න', nicHelp: 'ඔබේ ෆෝම් පිරවීමට පමණක් භාවිතා වේ. පසුව එක් කළ හැක.',
      terms: 'මගේ ඉල්ලීම් සකස් කිරීමට OnePath හට මගේ තොරතුරු භාවිතා කළ හැකි බවට එකඟ වෙමි.', submitLogin: 'පිවිසෙන්න', submitSignup: 'ගිණුම සාදන්න', wait: 'රැඳී සිටින්න…',
      haveNo: 'OnePath වලට අලුත්ද?', haveYes: 'දැනටමත් ගිණුමක් තිබේද?', switchSignup: 'ගිණුමක් සාදන්න', switchLogin: 'පිවිසෙන්න',
      strength: ['ඉතා කෙටියි', 'දුර්වලයි', 'මධ්‍යමයි', 'ශක්තිමත්'], rules: ['අක්ෂර 8ක් හෝ වැඩි', 'ඉංග්‍රීසි ලොකු අකුරක්', 'ඉංග්‍රීසි කුඩා අකුරක්', 'ඉලක්කමක්'],
      fixBelow: 'කරුණාකර දැක්වූ ක්ෂේත්‍ර නිවැරදි කරන්න.', welcome: 'සාදරයෙන් පිළිගනිමු', hi: 'ආයුබෝවන්', since: 'පිවිසී ඇත', profile: 'ඔබේ තොරතුරු', signedOutDone: 'ඔබ ඉවත් වී ඇත.',
      secure: 'ඔබේ මුරපදය ආපසු හැරවිය නොහැකි ආකාරයෙන් ගබඩා වේ. අපට එය නොපෙනේ.',
      e: { required: 'මෙය අවශ්‍යයි.', name_length: 'අක්ෂර 2ත් 60ත් අතර ඇතුළත් කරන්න.', name_chars: 'අකුරු, හිස්තැන්, තිත්, ඉරි පමණක් භාවිතා කරන්න.',
        email_invalid: 'name@example.com වැනි වලංගු ඊමේල් එකක් දෙන්න.', email_taken: 'මෙම ඊමේල් එකට ගිණුමක් දැනටමත් ඇත. පිවිසීමට උත්සාහ කරන්න.',
        phone_invalid: '077 123 4567 වැනි ශ්‍රී ලංකා ජංගම අංකයක් දෙන්න.', nic_invalid: 'මෙය වලංගු ජාතික හැඳුනුම්පත් අංකයක් නොවේ. පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
        password_short: 'අවම අක්ෂර 8ක් භාවිතා කරන්න.', password_long: 'අක්ෂර 128 හෝ අඩුවෙන් භාවිතා කරන්න.', password_weak: 'ලොකු අකුරක්, කුඩා අකුරක් සහ ඉලක්කමක් එක් කරන්න.',
        password_common: 'එම මුරපදය ඉතා සාමාන්‍යයි. අනුමාන කිරීමට අපහසු එකක් තෝරන්න.', password_has_email: 'මුරපදයේ ඊමේල් නම භාවිතා නොකරන්න.',
        match: 'මුරපද නොගැලපේ.', terms_required: 'ඉදිරියට යාමට එකඟ වන්න.', credentials: 'ඊමේල් හෝ මුරපදය වැරදියි.',
        locked: 'උත්සාහ කිරීම් වැඩියි. මිනිත්තු කිහිපයකින් නැවත උත්සාහ කරන්න.', network: 'OnePath සේවාදායකයට සම්බන්ධ විය නොහැක. සම්බන්ධතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.' },
    },
    ta: {
      login: 'உள்நுழைக', signup: 'கணக்கை உருவாக்கு', logout: 'வெளியேறு', account: 'என் கணக்கு',
      pass: 'கணக்கு அனுமதிச்சீட்டு', holder: 'உரிமையாளர்', mobile: 'மொபைல்', idno: 'அடையாளம்', yourName: 'உங்கள் பெயர்', stamps: ['பெயர்', 'தொடர்பு', 'கடவுச்சொல்', 'ஒப்புதல்'], stampHint: 'முத்திரைகளை நிரப்பி அனுமதிச்சீட்டைப் பெறுங்கள்.', ready: 'தயார்',
      sideTitle: 'எல்லா அலுவல்களுக்கும் ஒரே கணக்கு', sideSub: 'உங்கள் விவரங்களையும் கோரிக்கைகளையும் ஒரே இடத்தில் வைத்து, அதிகாரியிடமிருந்து விரைவாகத் தகவல் பெறுங்கள்.',
      pts: ['அடுத்த முறை உங்கள் விவரங்கள் தானாக நிரப்பப்படும்', 'ஆவணச் சிக்கல் பற்றி அதிகாரிகள் உங்களுக்குச் செய்தி அனுப்பலாம்', 'எல்லாக் கோரிக்கைகளையும் ஒரே இடத்தில் பாருங்கள்'],
      loginTitle: 'மீண்டும் வரவேற்கிறோம்', loginSub: 'உங்கள் கோரிக்கைகளைத் தொடர உள்நுழையுங்கள்.', signupTitle: 'உங்கள் கணக்கை உருவாக்குங்கள்', signupSub: 'சுமார் ஒரு நிமிடம் ஆகும். மொபைல் எண்ணும் மின்னஞ்சலும் போதும்.',
      name: 'முழுப் பெயர்', email: 'மின்னஞ்சல் முகவரி', phone: 'மொபைல் எண்', nic: 'தேசிய அடையாள அட்டை (விருப்பம்)', password: 'கடவுச்சொல்', confirm: 'கடவுச்சொல்லை உறுதிப்படுத்து',
      namePh: 'அடையாள அட்டையில் உள்ளபடி', phonePh: '077 123 4567', nicPh: '950720123V அல்லது 199507201234', pwPh: 'குறைந்தது 8 எழுத்துகள்',
      show: 'கடவுச்சொல்லைக் காட்டு', hide: 'கடவுச்சொல்லை மறை', nicHelp: 'உங்கள் படிவங்களை நிரப்ப மட்டுமே பயன்படும். பிறகும் சேர்க்கலாம்.',
      terms: 'என் கோரிக்கைகளைத் தயாரிக்க OnePath என் விவரங்களைப் பயன்படுத்த ஒப்புக்கொள்கிறேன்.', submitLogin: 'உள்நுழைக', submitSignup: 'கணக்கை உருவாக்கு', wait: 'காத்திருக்கவும்…',
      haveNo: 'OnePath-க்குப் புதியவரா?', haveYes: 'ஏற்கனவே கணக்கு உள்ளதா?', switchSignup: 'கணக்கை உருவாக்கு', switchLogin: 'உள்நுழைக',
      strength: ['மிகச் சிறியது', 'பலவீனம்', 'சரி', 'வலிமை'], rules: ['8 அல்லது அதற்கு மேற்பட்ட எழுத்துகள்', 'ஒரு பெரிய ஆங்கில எழுத்து', 'ஒரு சிறிய ஆங்கில எழுத்து', 'ஒரு எண்'],
      fixBelow: 'குறிக்கப்பட்ட புலங்களைச் சரிசெய்யுங்கள்.', welcome: 'வரவேற்கிறோம்', hi: 'வணக்கம்', since: 'உள்நுழைந்துள்ளீர்கள்', profile: 'உங்கள் விவரங்கள்', signedOutDone: 'நீங்கள் வெளியேறிவிட்டீர்கள்.',
      secure: 'உங்கள் கடவுச்சொல் திரும்பப் பெற முடியாத வடிவில் சேமிக்கப்படுகிறது. எங்களுக்குத் தெரியாது.',
      e: { required: 'இது தேவை.', name_length: '2 முதல் 60 எழுத்துகள் உள்ளிடவும்.', name_chars: 'எழுத்துகள், இடைவெளி, புள்ளி, கோடு மட்டும் பயன்படுத்தவும்.',
        email_invalid: 'name@example.com போன்ற சரியான மின்னஞ்சலை உள்ளிடவும்.', email_taken: 'இந்த மின்னஞ்சலுக்குக் கணக்கு ஏற்கனவே உள்ளது. உள்நுழைய முயலுங்கள்.',
        phone_invalid: '077 123 4567 போன்ற இலங்கை மொபைல் எண்ணை உள்ளிடவும்.', nic_invalid: 'இது சரியான அடையாள அட்டை எண் அல்ல. சரிபார்த்து மீண்டும் முயலவும்.',
        password_short: 'குறைந்தது 8 எழுத்துகள் பயன்படுத்தவும்.', password_long: '128 எழுத்துகளுக்குள் வைக்கவும்.', password_weak: 'பெரிய எழுத்து, சிறிய எழுத்து, எண் சேர்க்கவும்.',
        password_common: 'அந்தக் கடவுச்சொல் மிகவும் பொதுவானது. ஊகிக்க கடினமானதைத் தேர்ந்தெடுக்கவும்.', password_has_email: 'கடவுச்சொல்லில் மின்னஞ்சல் பெயரைப் பயன்படுத்த வேண்டாம்.',
        match: 'கடவுச்சொற்கள் பொருந்தவில்லை.', terms_required: 'தொடர ஒப்புக்கொள்ளுங்கள்.', credentials: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு.',
        locked: 'அதிக முயற்சிகள். சில நிமிடங்கள் கழித்து மீண்டும் முயலவும்.', network: 'OnePath சேவையகத்தை அடைய முடியவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.' },
    },
  };
  function T(l) { return STR[l] || STR.en; }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = text; return n; }
  function ic(name, size) { return window.EkaIcons ? window.EkaIcons.el(name, size || 18) : document.createElement('span'); }

  // ---------- session ----------
  function token() { try { return localStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function user() { try { return JSON.parse(localStorage.getItem(UK) || 'null'); } catch (e) { return null; } }
  function save(tok, u) { try { localStorage.setItem(TK, tok); localStorage.setItem(UK, JSON.stringify(u)); } catch (e) {} fire(); }
  function signOut() { try { localStorage.removeItem(TK); localStorage.removeItem(UK); } catch (e) {} fire(); }
  function fire() { listeners.slice().forEach(function (f) { try { f(user()); } catch (e) {} }); }
  function authHeader() { var t = token(); return t ? { Authorization: 'Bearer ' + t } : {}; }

  function post(path, body) {
    var ctrl = new AbortController(); var timer = setTimeout(function () { ctrl.abort(); }, 10000);
    return fetch(BASE() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); })
      .catch(function () { return { status: 0, data: null }; })
      .then(function (v) { clearTimeout(timer); return v; });
  }

  // Drops a stale token (expired, or the account was removed). Keeps it if the server is simply unreachable.
  function verify() {
    if (!token()) return Promise.resolve(null);
    return fetch(BASE() + '/api/auth/me', { headers: authHeader() })
      .then(function (r) { if (r.status === 401) { signOut(); return null; } return r.ok ? r.json().then(function (d) { save(token(), d.user); return d.user; }) : user(); })
      .catch(function () { return user(); });
  }

  // ---------- validation (mirrors the server) ----------
  var V = {
    full_name: function (v) { v = v.replace(/\s+/g, ' ').trim(); if (!v) return 'required'; if (v.length < 2 || v.length > 60) return 'name_length'; return /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(v) ? '' : 'name_chars'; },
    email: function (v) { v = v.trim(); if (!v) return 'required'; return v.length <= 254 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(v) && v.indexOf('..') < 0 && !/^\.|\.@/.test(v) ? '' : 'email_invalid'; },
    phone: function (v) { v = v.replace(/[\s\-()]/g, ''); if (!v) return 'required'; return /^(\+94|94|0)7[0124-8]\d{7}$/.test(v) ? '' : 'phone_invalid'; },
    nic: function (v) { v = v.replace(/[\s-]/g, ''); if (!v) return ''; return /^(\d{9}[VvXx]|\d{12})$/.test(v) ? '' : 'nic_invalid'; },
  };
  var COMMON = ['password', 'password1', 'password123', 'passw0rd', 'qwerty123', 'qwertyuiop', 'letmein123', 'welcome123', 'admin1234', 'iloveyou1', 'abc12345', '12345678', '123456789', '1234567890', '11111111', 'srilanka123', 'colombo123', 'ekapaara1'];
  function checks(pw) { return [pw.length >= 8, /[A-Z]/.test(pw), /[a-z]/.test(pw), /\d/.test(pw)]; }
  function pwError(pw, email) {
    if (!pw) return 'required'; if (pw.length < 8) return 'password_short'; if (pw.length > 128) return 'password_long';
    var c = checks(pw); if (!(c[1] && c[2] && c[3])) return 'password_weak';
    if (COMMON.indexOf(pw.toLowerCase()) >= 0) return 'password_common';
    var local = (email || '').split('@')[0]; if (local.length >= 4 && pw.toLowerCase().indexOf(local.toLowerCase()) >= 0) return 'password_has_email';
    return '';
  }
  function score(pw) { if (pw.length < 8) return 0; var c = checks(pw), n = c[1] + c[2] + c[3]; var long = pw.length >= 12, sym = /[^A-Za-z0-9]/.test(pw); if (n < 3) return 1; return (long || sym) ? 3 : 2; }

  // ---------- form building ----------
  function field(F, key, label, opts) {
    opts = opts || {};
    var id = 'ac-' + key, wrap = el('div', 'ac-field'), lab = el('label', 'ac-label', label); lab.htmlFor = id;
    var box = el('div', 'ac-inputbox'), input = el('input', 'ac-input'); input.id = id; input.name = key; input.type = opts.type || 'text';
    input.autocomplete = opts.auto || 'off'; if (opts.ph) input.placeholder = opts.ph; if (opts.mode) input.inputMode = opts.mode; input.spellcheck = false;
    if (opts.max) input.maxLength = opts.max;
    var err = el('p', 'ac-err'); err.id = id + '-e'; err.setAttribute('role', 'alert'); err.hidden = true;
    input.setAttribute('aria-describedby', id + '-e');
    if (opts.icon) box.append(ic(opts.icon, 18));
    box.append(input);
    wrap.append(lab, box);
    if (opts.help) wrap.append(el('p', 'ac-help', opts.help));
    wrap.append(err);
    F.fields[key] = { input: input, err: err, box: box, validate: opts.validate, touched: false };
    function run(show) { var f = F.fields[key], code = f.validate ? f.validate(input.value) : ''; if (show) F.show(key, code); return code; }
    input.addEventListener('blur', function () { F.fields[key].touched = true; run(true); });
    input.addEventListener('input', function () { if (F.fields[key].touched || !F.fields[key].err.hidden) run(true); if (opts.onInput) opts.onInput(); });
    return { wrap: wrap, box: box, input: input };
  }

  function Form(lang) {
    var F = { fields: {}, lang: lang };
    F.show = function (key, code) {
      var f = F.fields[key]; if (!f) return;
      f.err.hidden = !code; f.err.textContent = code ? (T(lang).e[code] || code) : '';
      f.box.classList.toggle('is-bad', !!code); f.input.setAttribute('aria-invalid', code ? 'true' : 'false');
    };
    F.validateAll = function () {
      var first = null, bad = false;
      Object.keys(F.fields).forEach(function (k) { var f = F.fields[k]; f.touched = true; var c = f.validate ? f.validate(f.input.value) : ''; F.show(k, c); if (c) { bad = true; if (!first) first = f.input; } });
      if (first) first.focus();
      return !bad;
    };
    F.apply = function (errors) {
      var first = null;
      Object.keys(errors).forEach(function (k) { if (F.fields[k]) { F.show(k, errors[k]); if (!first) first = F.fields[k].input; } });
      if (first) first.focus();
    };
    return F;
  }

  function passwordField(F, lang, strengthBox) {
    var s = T(lang), f = field(F, 'password', s.password, { type: 'password', auto: strengthBox ? 'new-password' : 'current-password', icon: 'lock', ph: strengthBox ? s.pwPh : '', max: 128,
      validate: function (v) { if (!strengthBox) return v ? '' : 'required'; var em = F.fields.email ? F.fields.email.input.value : ''; return pwError(v, em); }, onInput: strengthBox ? draw : null });
    var eye = el('button', 'ac-eye'); eye.type = 'button'; eye.setAttribute('aria-label', s.show); eye.append(ic('eye', 18));
    eye.addEventListener('click', function () { var show = f.input.type === 'password'; f.input.type = show ? 'text' : 'password'; eye.setAttribute('aria-label', show ? s.hide : s.show); eye.setAttribute('aria-pressed', show ? 'true' : 'false'); });
    f.box.append(eye);
    var meter, bars, label, list;
    if (strengthBox) {
      meter = el('div', 'ac-meter'); bars = el('div', 'ac-meter__bars'); for (var i = 0; i < 3; i++) bars.append(el('span'));
      label = el('span', 'ac-meter__l'); meter.append(bars, label);
      list = el('ul', 'ac-rules'); s.rules.forEach(function (r) { list.append(el('li', '', r)); });
      f.wrap.insertBefore(meter, f.wrap.querySelector('.ac-err')); f.wrap.insertBefore(list, f.wrap.querySelector('.ac-err'));
    }
    function draw() {
      if (!strengthBox) return; var pw = f.input.value, sc = pw ? score(pw) : -1, c = checks(pw);
      meter.dataset.s = String(sc < 0 ? 0 : sc); meter.hidden = !pw; label.textContent = pw ? s.strength[sc] : '';
      [].forEach.call(bars.children, function (b, i) { b.classList.toggle('on', sc >= i + 1); });
      [].forEach.call(list.children, function (li, i) { li.classList.toggle('ok', c[i]); });
    }
    draw();
    return f;
  }

  function buildForm(mode, lang, done, pass) {
    var s = T(lang), F = Form(lang), signup = mode === 'signup';
    var form = el('form', 'ac-form'); form.noValidate = true; form.autocomplete = 'on';
    var top = el('p', 'ac-formerr'); top.setAttribute('role', 'alert'); top.hidden = true;
    form.append(top);
    var confirmField;
    if (signup) form.append(field(F, 'full_name', s.name, { icon: 'user', auto: 'name', ph: s.namePh, max: 80, validate: V.full_name }).wrap);
    form.append(field(F, 'email', s.email, { icon: 'mail', type: 'email', auto: signup ? 'email' : 'username', mode: 'email', max: 254, validate: V.email, onInput: function () { if (signup && F.fields.password.input.value) F.show('password', pwError(F.fields.password.input.value, F.fields.email.input.value)); } }).wrap);
    if (signup) form.append(field(F, 'phone', s.phone, { icon: 'phone', type: 'tel', auto: 'tel', mode: 'tel', ph: s.phonePh, max: 20, validate: V.phone }).wrap);
    if (signup) form.append(field(F, 'nic', s.nic, { icon: 'idcard', auto: 'off', ph: s.nicPh, max: 20, help: s.nicHelp, validate: V.nic }).wrap);
    form.append(passwordField(F, lang, signup).wrap);
    if (signup) {
      confirmField = field(F, 'confirm', s.confirm, { type: 'password', icon: 'lock', auto: 'new-password', max: 128, validate: function (v) { return v ? (v === F.fields.password.input.value ? '' : 'match') : 'required'; } });
      form.append(confirmField.wrap);
      F.fields.password.input.addEventListener('input', function () { if (F.fields.confirm.input.value) F.show('confirm', F.fields.confirm.validate(F.fields.confirm.input.value)); });
      var tw = el('div', 'ac-field ac-terms'), tl = el('label', 'ac-check'), cb = el('input'); cb.type = 'checkbox'; cb.id = 'ac-terms'; cb.name = 'accept_terms';
      cb.setAttribute('aria-describedby', 'ac-terms-e'); tl.append(cb, el('span', '', s.terms));
      var te = el('p', 'ac-err'); te.id = 'ac-terms-e'; te.setAttribute('role', 'alert'); te.hidden = true; tw.append(tl, te);
      F.fields.accept_terms = { input: cb, err: te, box: tl, validate: function () { return cb.checked ? '' : 'terms_required'; } };
      cb.addEventListener('change', function () { F.show('accept_terms', F.fields.accept_terms.validate()); });
      form.append(tw);
    }
    form.addEventListener('input', function () { updatePass(pass, F); }); form.addEventListener('change', function () { updatePass(pass, F); });
    var submit = el('button', 'ek-btn ek-btn--primary ac-submit', signup ? s.submitSignup : s.submitLogin); submit.type = 'submit';
    form.append(submit, el('p', 'ac-secure', s.secure));
    var busy = false;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault(); if (busy) return;
      top.hidden = true;
      if (!F.validateAll()) { top.textContent = s.fixBelow; top.hidden = false; return; }
      var body = signup ? { full_name: F.fields.full_name.input.value, email: F.fields.email.input.value, phone: F.fields.phone.input.value, nic: F.fields.nic.input.value, password: F.fields.password.input.value, accept_terms: F.fields.accept_terms.input.checked, language: lang }
        : { email: F.fields.email.input.value, password: F.fields.password.input.value };
      busy = true; submit.disabled = true; submit.textContent = s.wait;
      post(signup ? '/api/auth/signup' : '/api/auth/login', body).then(function (r) {
        busy = false; submit.disabled = false; submit.textContent = signup ? s.submitSignup : s.submitLogin;
        if (r.status === 200 && r.data && r.data.token) { save(r.data.token, r.data.user); done(r.data.user, signup); return; }
        var d = r.data && r.data.detail, errors = d && d.errors;
        if (r.status === 0 || !errors) { top.textContent = s.e.network; top.hidden = false; return; }
        if (errors.form) { top.textContent = s.e[errors.form] || s.e.credentials; top.hidden = false; if (errors.form === 'credentials') { F.fields.password.input.value = ''; F.fields.password.input.focus(); } return; }
        F.apply(errors); top.textContent = s.fixBelow; top.hidden = false;
      });
    });
    return form;
  }


  // The side panel is a boarding-pass style card that fills in live as the person types.
  function svgEl(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }
  function buildPass(lang, mode) {
    var s = T(lang), signup = mode === 'signup', card = el('div', 'ac-pass'), on = {};
    var head = el('div', 'ac-pass__h'); head.append(el('span', 'ac-pass__brand', 'OnePath'), el('span', 'ac-pass__kind', s.pass));
    var route = svgEl('<svg class="ac-route" viewBox="0 0 260 46" aria-hidden="true"><path class="ac-route__bg" d="M8 34C50 34 56 10 100 10s58 24 100 24c24 0 38-10 52-24"/><path class="ac-route__fg" d="M8 34C50 34 56 10 100 10s58 24 100 24c24 0 38-10 52-24"/><circle cx="8" cy="34" r="5" class="ac-route__d"/><circle cx="100" cy="10" r="4" class="ac-route__d"/><circle cx="200" cy="34" r="4" class="ac-route__d"/><circle cx="252" cy="10" r="6" class="ac-route__pin"/></svg>');
    var holder = el('div', 'ac-pass__f'); holder.append(el('span', 'ac-pass__l', s.holder)); on.name = el('b', 'ac-pass__name', signup ? s.yourName : '—'); on.name.dataset.empty = '1'; holder.append(on.name);
    var row = el('div', 'ac-pass__row'), a = el('div', 'ac-pass__f'), b = el('div', 'ac-pass__f');
    a.append(el('span', 'ac-pass__l', s.mobile)); on.phone = el('b', '', '+94 7•• ••• •••'); a.append(on.phone);
    b.append(el('span', 'ac-pass__l', s.idno)); on.nic = el('b', '', '•••••••••'); b.append(on.nic);
    row.append(a, b);
    var bars = el('div', 'ac-pass__bars'); bars.setAttribute('aria-hidden', 'true'); for (var i = 0; i < 28; i++) { var bar = el('span'); bar.style.flexGrow = String(1 + ((i * 7) % 4)); bars.append(bar); }
    card.append(head, route, holder);
    if (signup) card.append(row);
    card.append(bars);
    var wrap = el('div', 'ac-passwrap'); wrap.append(card);
    var st = el('ol', 'ac-stamps'); on.stamps = [];
    if (signup) { s.stamps.forEach(function (n) { var li = el('li'); li.append(el('span', 'ac-stamp'), el('span', 'ac-stamp__n', n)); st.append(li); on.stamps.push(li); }); wrap.append(st, (on.hint = el('p', 'ac-hint', s.stampHint))); }
    on.card = card; on.signup = signup; on.lang = lang;
    return { node: wrap, on: on };
  }
  function updatePass(P, F) {
    if (!P || !P.on.signup) return; var o = P.on, g = function (k) { return F.fields[k] ? F.fields[k].input.value : ''; }, s = T(o.lang);
    var nm = g('full_name').replace(/\s+/g, ' ').trim();
    o.name.textContent = nm || s.yourName; o.name.dataset.empty = nm ? '' : '1';
    var ph = g('phone').replace(/[\s\-()]/g, ''), m = ph.match(/(7[0124-8]\d{7})$/);
    o.phone.textContent = m && !V.phone(ph) ? '+94 ' + m[1].slice(0, 2) + ' ' + m[1].slice(2, 5) + ' ' + m[1].slice(5) : '+94 7•• ••• •••';
    var nic = g('nic').replace(/[\s-]/g, '').toUpperCase(); o.nic.textContent = nic && !V.nic(nic) ? nic.slice(0, 4) + '•••••' + nic.slice(-2) : '•••••••••';
    var done = [!V.full_name(g('full_name')), !V.email(g('email')) && !V.phone(g('phone')), !pwError(g('password'), g('email')) && g('confirm') === g('password') && !!g('confirm'), !!(F.fields.accept_terms && F.fields.accept_terms.input.checked)];
    var all = done.every(Boolean);
    o.stamps.forEach(function (li, i) { var was = li.classList.contains('on'); li.classList.toggle('on', done[i]); if (done[i] && !was) { li.classList.remove('pop'); void li.offsetWidth; li.classList.add('pop'); } });
    o.card.classList.toggle('is-ready', all); o.hint.textContent = all ? s.ready : s.stampHint;
  }

  // ---------- views ----------
  function profile(lang, onLogout) {
    var s = T(lang), u = user(), card = el('div', 'ac-card ac-profile');
    var av = el('div', 'ac-avatar', initials(u && u.full_name)); av.setAttribute('aria-hidden', 'true');
    card.append(av, el('h1', 'ac-title', s.hi + ', ' + first(u && u.full_name)), el('p', 'ac-sub', s.profile));
    var dl = el('dl', 'ac-dl');
    [['name', u && u.full_name], ['email', u && u.email], ['phone', u && u.phone], ['nic', u && u.nic]].forEach(function (p) { if (p[1]) { dl.append(el('dt', '', s[p[0]].replace(/ \(.*\)/, '')), el('dd', '', p[1])); } });
    var out = el('button', 'ek-btn ek-btn--soft'); out.type = 'button'; out.append(ic('logout', 18), document.createTextNode(s.logout));
    out.addEventListener('click', function () { signOut(); onLogout(); });
    card.append(dl, out);
    return card;
  }
  function first(n) { return (n || '').split(' ')[0] || ''; }
  function initials(n) { var p = (n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }

  // opts: { lang, mode: 'login'|'signup', setMode(m), onDone(user, isNew), onLogout() }
  // Forgot password: asks for the email. The answer is the same whether or not an account exists.
  function forgotCard(lang, opts) {
    var s = T(lang), card = el('div', 'ac-card');
    var back = el('button', 'ac-link', 'Back to log in'); back.type = 'button';
    back.addEventListener('click', function () { opts.setMode('login'); });
    card.append(el('h1', 'ac-title', 'Reset your password'),
      el('p', 'ac-sub', 'Enter the email you signed up with. If an account matches, we will send a reset link. The link works once and expires in 30 minutes.'));
    var form = el('form', 'ac-form'); form.noValidate = true;
    var lab = el('label', 'ac-label', 'Email address'); lab.htmlFor = 'ac-forgot-email';
    var box = el('div', 'ac-inputbox'), input = el('input', 'ac-input');
    input.id = 'ac-forgot-email'; input.type = 'email'; input.autocomplete = 'email'; input.placeholder = 'name@example.com';
    box.append(ic('mail', 18), input);
    var status = el('p', 'ac-formerr'); status.setAttribute('role', 'status'); status.hidden = true;
    var go = el('button', 'ek-btn ek-btn--primary ac-submit', 'Send reset link'); go.type = 'submit';
    form.append(lab, box, status, go);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = input.value.trim();
      status.className = 'ac-formerr';
      if (!email) { status.textContent = 'Please enter your email address.'; status.hidden = false; input.focus(); return; }
      go.disabled = true; go.textContent = s.wait;
      post('/api/auth/forgot', { email: email }).then(function (r) {
        go.disabled = false; go.textContent = 'Send reset link';
        if (r.status === 0) { status.textContent = s.e.network; status.hidden = false; return; }
        status.className = 'ac-formerr ac-formok';
        status.textContent = (r.data && r.data.message) || 'If an account exists for that email, a reset link has been sent.';
        status.hidden = false;
      });
    });
    card.append(form, back);
    return card;
  }

  function view(opts) {
    var lang = opts.lang, s = T(lang), mode = opts.mode === 'signup' ? 'signup' : opts.mode === 'forgot' ? 'forgot' : 'login';
    var wrap = el('section', 'ac-wrap');
    var side = el('aside', 'ac-side');
    side.append(el('h2', 'ac-side__t', s.sideTitle), el('p', 'ac-side__s', s.sideSub));
    var pass = buildPass(lang, mode);
    side.append(pass.node);
    if (user()) { var m = el('div', 'ac-main'); m.append(profile(lang, opts.onLogout)); wrap.append(side, m); return wrap; }
    if (mode === 'forgot') { var fm = el('div', 'ac-main'); fm.append(forgotCard(lang, opts)); wrap.append(side, fm); return wrap; }
    var card = el('div', 'ac-card');
    var tabs = el('div', 'ac-tabs'); tabs.setAttribute('role', 'tablist');
    [['login', s.login], ['signup', s.signup]].forEach(function (t) {
      var b = el('button', 'ac-tab', t[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', mode === t[0] ? 'true' : 'false');
      b.addEventListener('click', function () { if (mode !== t[0]) opts.setMode(t[0]); }); tabs.append(b);
    });
    var signup = mode === 'signup';
    card.append(tabs, el('h1', 'ac-title', signup ? s.signupTitle : s.loginTitle), el('p', 'ac-sub', signup ? s.signupSub : s.loginSub), buildForm(mode, lang, opts.onDone, pass.on ? pass : null));
    var sw = el('p', 'ac-switch', (signup ? s.haveYes : s.haveNo) + ' '); var link = el('button', 'ac-link', signup ? s.switchLogin : s.switchSignup); link.type = 'button';
    link.addEventListener('click', function () { opts.setMode(signup ? 'login' : 'signup'); }); sw.append(link); card.append(sw);
    if (!signup) {
      var fp = el('p', 'ac-switch'), fb = el('button', 'ac-link', 'Forgot your password?'); fb.type = 'button';
      fb.addEventListener('click', function () { opts.setMode('forgot'); }); fp.append(fb); card.append(fp);
    }
    var main = el('div', 'ac-main'); main.append(card); wrap.append(side, main);
    return wrap;
  }

  // Header control. Signed out: a Log in button. Signed in: initials and first name.
  function chip(opts) {
    var s = T(opts.lang), u = user(), b = el('button', u ? 'ac-chip ac-chip--in' : 'ek-btn ek-btn--ghost ek-btn--sm ac-chip'); b.type = 'button';
    if (u) { var a = el('span', 'ac-chip__a', initials(u.full_name)); a.setAttribute('aria-hidden', 'true'); b.append(a, el('span', 'ac-chip__n', first(u.full_name))); b.setAttribute('aria-label', s.account + ': ' + u.full_name); }
    else { b.append(ic('user', 18), el('span', 'ac-chip__n', s.login)); }
    b.addEventListener('click', opts.onOpen);
    return b;
  }

  window.EkaAccount = { view: view, chip: chip, user: user, token: token, authHeader: authHeader, signOut: signOut, verify: verify, onChange: function (f) { listeners.push(f); }, strings: T };
})();
