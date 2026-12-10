(function () {
  'use strict';

  // Officer console. All text goes through textContent (never innerHTML): request data comes from citizens.
  var API = (new URLSearchParams(location.search).get('api') || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8000' : 'https://onepath-9rc2.onrender.com')).replace(/\/$/, '');
  var KEY = 'ekapaara-admin-token';
  var SERVICE = { transcript: 'University transcript', police: 'Police clearance', nic: 'ID renewal (NIC)', utility: 'Utility issue' };
  var SVC_ICON = { transcript: 'graduation', police: 'shield', nic: 'idcard', utility: 'bolt' };
  var SVC_INFO = {
    transcript: {
      blurb: 'Official and sealed transcripts for study or work abroad. Check identity, the degree record and the delivery address.',
      docs: [['Identity (NIC or passport)', ['nic', 'passport', 'identity', 'id_']], ['Degree or student record', ['degree', 'student', 'record', 'certificate', 'transcript']]],
      quick: [['Student record', 'We could not match your student record. Please upload a copy of your student ID or degree certificate.'], ['Delivery address', 'Please confirm the address or institution the sealed transcript should be sent to.']]
    },
    police: {
      blurb: 'Police clearance certificates for visas, migration and jobs. Check identity, the purpose and the supporting documents.',
      docs: [['National ID (NIC)', ['nic', 'identity', 'id_']], ['Passport copy', ['passport']], ['Reason for the certificate', ['purpose', 'letter', 'visa', 'employer']]],
      quick: [['Passport copy', 'Please upload a clear copy of the photo page of your passport.'], ['Purpose letter', 'Please upload the letter from the embassy or employer that asks for the certificate.']]
    },
    nic: {
      blurb: 'New and replacement national identity cards. Check the birth certificate, the photo and the old card or loss report.',
      docs: [['Birth certificate', ['birth']], ['Passport-style photo', ['photo', 'picture']], ['Old NIC or police report', ['old', 'nic', 'police', 'report', 'loss']]],
      quick: [['Photo size', 'Your photo does not meet the size rules. Please upload a recent passport-style photo with a plain background.'], ['Birth certificate', 'Please upload a clear copy of your full birth certificate (not the short extract).']]
    },
    utility: {
      blurb: 'Disputes about electricity or water bills. Check the account number, the bill copy and what is being disputed.',
      docs: [['Latest bill copy', ['bill', 'invoice']], ['Account number', ['account', 'meter']], ['Proof of identity', ['nic', 'identity', 'id_']]],
      quick: [['Bill copy', 'Please upload a clear copy of the bill you are disputing, showing the account number and the amount.'], ['Meter reading', 'Please send a photo of your meter showing today\'s reading.']]
    }
  };
  function scope() { return SERVICE[S.view] ? S.view : null; }
  function pendingOf(svc) { return S.rows.filter(function (r) { return r.service === svc && r.review === 'pending'; }).length; }
  function rowsScoped() { var sc = scope(); return sc ? S.rows.filter(function (r) { return r.service === sc; }) : S.rows; }
  var REVIEW = { draft: 'Citizen drafting', pending: 'Needs review', info_requested: 'Info requested', approved: 'Approved', rejected: 'Rejected' };
  var REVIEW_ORDER = ['pending', 'info_requested', 'approved', 'rejected', 'draft'];
  var STEP = { done: 'Done', pending: 'Pending', running: 'Running', needs_approval: 'Awaiting citizen approval' };
  var QUICK = [
    ['Clearer photo', 'Your document photo is hard to read. Please upload a clear, well-lit photo that shows all four corners.'],
    ['Missing document', 'One required document is missing. Please check the list in your request and upload it.'],
    ['Visit date', 'Please choose a visit date on a weekday between 8:30 am and 4:15 pm.'],
    ['Not eligible', 'We cannot continue with this request because it does not meet the requirements for this service.'],
    ['Bring originals', 'Your request is complete. Please bring your original documents to your appointment.']
  ];

  var root = document.getElementById('admin');
  var S = { token: sessionStorage.getItem(KEY) || '', rows: [], counts: {}, view: 'overview', filter: 'all', svc: 'all', q: '', sel: null, detail: null, timer: null, loadedAt: null, thread: [], chatTimer: null };

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function ic(name, size) { return window.EkaIcons ? window.EkaIcons.el(name, size || 18) : document.createTextNode(''); }
  function svcName(s) { return SERVICE[s] || (s ? String(s) : 'Not chosen yet'); }
  function svcIcon(s) { return SVC_ICON[s] || 'file'; }
  function when(iso) { if (!iso) return ''; var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
  function hm(d) { return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function ageMin(iso) { var d = new Date(iso); return isNaN(d) ? 0 : Math.max(0, (Date.now() - d.getTime()) / 60000); }
  function span(iso) {
    var m = Math.round(ageMin(iso));
    if (m < 2) return 'just now';
    if (m < 60) return m + ' min';
    if (m < 60 * 36) return Math.round(m / 60) + ' h';
    return Math.round(m / 1440) + ' days';
  }
  function ago(iso) { if (!iso) return ''; var s = span(iso); return s === 'just now' ? s : s + ' ago'; }
  function nice(k) { var t = String(k).replace(/_/g, ' ').replace(/nic/gi, 'NIC'); return t.charAt(0).toUpperCase() + t.slice(1); }
  function svgEl(tag, attrs) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }

  function api(path, opts) {
    opts = opts || {};
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: Object.assign({ 'X-Admin-Token': S.token }, opts.body ? { 'Content-Type': 'application/json' } : {}),
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      if (r.status === 401) { signOut('That access code was not accepted. Check it for typos and try again.'); throw new Error('auth'); }
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(typeof j.detail === 'string' ? j.detail : 'Request failed (' + r.status + ')'); e.status = r.status; throw e; }
        return j;
      });
    });
  }

  function toast(msg, bad) {
    var t = el('div', 'ad-toast' + (bad ? ' ad-toast--err' : ''), msg);
    t.setAttribute('role', 'status'); document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  function themeBtn() {
    var b = el('button', 'ek-theme'); b.type = 'button';
    b.innerHTML = '<svg class="i-sun" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><svg class="i-moon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" fill="currentColor"/></svg>';
    function sync() { var d = document.documentElement.getAttribute('data-theme') === 'dark'; b.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); b.setAttribute('aria-pressed', d ? 'true' : 'false'); }
    b.onclick = function () {
      var r = document.documentElement, n = r.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      r.classList.add('theme-anim'); r.setAttribute('data-theme', n);
      try { localStorage.setItem('ekapaara-theme', n); } catch (e) {}
      sync(); setTimeout(function () { r.classList.remove('theme-anim'); }, 450);
    };
    sync(); return b;
  }

  function logo() { var m = el('div', 'ax-logo'), im = el('img', 'ax-logo__img'); im.src = 'assets/brand/onepath-mark.png'; im.alt = ''; im.width = 44; im.height = 44; m.append(im); return m; }

  // ---------- sign in ----------
  function renderLogin(message) {
    var page = el('div', 'ax-login');
    var art = el('aside', 'ax-login__art');
    var rings = el('div', 'ax-rings'); rings.setAttribute('aria-hidden', 'true');
    art.append(rings);
    var copy = el('div', 'ax-login__copy');
    copy.append(logo(), el('h1', '', 'OnePath Officer Console'), el('p', '', 'Review citizen errands, check documents and reply in one place.'));
    var pts = el('ul', 'ax-login__pts');
    ['Every request in one queue', 'Documents and progress at a glance', 'Replies reach the citizen straight away'].forEach(function (t) { var li = el('li'); li.append(ic('check', 16), document.createTextNode(t)); pts.append(li); });
    copy.append(pts); art.append(copy);

    var box = el('form', 'ax-login__form');
    var top = el('div', 'ax-login__top'); top.append(themeBtn()); box.append(top);
    var lk = el('div', 'ax-login__ic'); lk.append(ic('shield', 30));
    box.append(lk, el('h2', '', 'Officer sign-in'), el('p', 'ax-muted', 'Enter the officer access code your administrator gave you. It is kept only in this browser tab and is cleared when you close it.'));
    var f = el('label', 'ad-field', 'Officer access code'), inp = el('input'); inp.type = 'password'; inp.autocomplete = 'off'; inp.required = true; inp.placeholder = 'Paste or type your code';
    var wrapIn = el('div', 'ax-codebox'), eye = el('button', 'ax-codeeye', 'Show'); eye.type = 'button'; eye.setAttribute('aria-label', 'Show access code');
    eye.onclick = function () { var show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; eye.textContent = show ? 'Hide' : 'Show'; eye.setAttribute('aria-label', show ? 'Hide access code' : 'Show access code'); };
    wrapIn.append(inp, eye); f.append(wrapIn);
    var err = el('p', 'ad-err', message || ''); err.setAttribute('role', 'alert');
    var go = el('button', 'ek-btn ek-btn--primary ek-btn--lg', 'Sign in'); go.type = 'submit'; go.style.width = '100%';
    box.append(f, err, go, el('p', 'ax-fine', 'Authorised officers only. Actions are recorded in the audit log.'));
    box.onsubmit = function (e) {
      e.preventDefault(); S.token = inp.value.trim(); go.disabled = true;
      load().then(function () { sessionStorage.setItem(KEY, S.token); start(); }).catch(function (x) {
        S.token = ''; go.disabled = false;
        if (x.message !== 'auth') err.textContent = x.status === 503 ? 'The admin console is switched off. Set ADMIN_TOKEN in backend/.env and restart the backend.' : 'Could not reach the backend at ' + API + '. Is it running?';
      });
    };
    page.append(art, box); root.textContent = ''; root.append(page); inp.focus();
  }
  function signOut(msg) { clearInterval(S.timer); clearInterval(S.chatTimer); S.token = ''; S.sel = null; S.detail = null; sessionStorage.removeItem(KEY); renderLogin(msg); }

  // ---------- data ----------
  function load() { return api('/api/admin/requests').then(function (r) { S.rows = r.requests; S.counts = r.counts; S.loadedAt = new Date(); }); }
  function loadDetail(id) { return api('/api/admin/requests/' + encodeURIComponent(id)).then(function (d) { S.detail = d; }); }
  function count(k) { return scope() ? rowsScoped().filter(function (r) { return r.review === k; }).length : (S.counts[k] || 0); }
  function visible() {
    var q = S.q.trim().toLowerCase();
    return S.rows.filter(function (r) {
      if (S.filter !== 'all' && r.review !== S.filter) return false;
      if (scope() && r.service !== scope()) return false;
      if (!scope() && S.svc !== 'all' && r.service !== S.svc) return false;
      if (!q) return true;
      return [r.reference, r.case_id, svcName(r.service), r.case_status].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }
  function pendingSorted() { return S.rows.filter(function (r) { return r.review === 'pending'; }).sort(function (a, b) { return (a.created_at || '').localeCompare(b.created_at || ''); }); }

  function pill(status) { return el('span', 'ad-pill ad-pill--' + status, REVIEW[status] || status); }
  function waitTone(iso) { var m = ageMin(iso); return m > 72 * 60 ? 'late' : m > 24 * 60 ? 'warn' : 'ok'; }

  // ---------- chrome ----------
  function goto(v) { S.view = v; S.filter = 'all'; S.sel = null; S.detail = null; S.q = ''; drawAll(); window.scrollTo(0, 0); }

  function sidebar() {
    var side = el('aside', 'ax-side');
    var brand = el('div', 'ax-brand'); brand.append(logo());
    var bt = el('div'); bt.append(el('strong', '', 'OnePath'), el('span', '', 'Officer Console')); brand.append(bt);
    var nav = el('nav', 'ax-nav'); nav.setAttribute('aria-label', 'Sections');
    function item(view, label, icon, badge) {
      var b = el('button', 'ax-nav__b'); b.type = 'button'; b.setAttribute('aria-current', S.view === view ? 'page' : 'false');
      b.append(ic(icon, 20), el('span', '', label));
      if (badge) b.append(el('em', 'ax-badge', String(badge)));
      b.onclick = function () { goto(view); }; nav.append(b);
    }
    item('overview', 'Overview', 'sunrise');
    item('all', 'All requests', 'inbox', count0('pending'));
    nav.append(el('p', 'ax-nav__g', 'Service desks'));
    Object.keys(SERVICE).forEach(function (k) { item(k, SERVICE[k], svcIcon(k), pendingOf(k)); });
    var foot = el('div', 'ax-side__foot');
    var live = el('div', 'ax-live'); live.id = 'ax-live'; live.append(el('i', 'ax-live__dot'), el('span', '', S.loadedAt ? 'Live · updated ' + hm(S.loadedAt) : 'Connecting'));
    var row = el('div', 'ax-side__row'); row.append(themeBtn());
    var out = el('button', 'ek-btn ax-out', 'Sign out'); out.type = 'button'; out.onclick = function () { signOut(''); }; row.append(out);
    foot.append(live, row);
    side.append(brand, nav, foot); return side;
  }
  function count0(k) { return S.counts[k] || 0; }

  function head(title, sub, actions) {
    var h = el('header', 'ax-head'), t = el('div'); t.append(el('h1', '', title), el('p', 'ax-muted', sub)); h.append(t);
    if (actions) h.append(actions); return h;
  }
  function refreshBtn() {
    var b = el('button', 'ek-btn ek-btn--soft ek-btn--sm'); b.type = 'button'; b.append(ic('clock', 16), document.createTextNode('Refresh'));
    b.onclick = function () { load().then(function () { toast('Up to date'); drawAll(); }).catch(function () {}); }; return b;
  }

  // ---------- overview ----------
  function greeting() { var h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }

  function kpi(key, label, value, note, icon, tone) {
    var b = el('button', 'ax-kpi ax-kpi--' + tone); b.type = 'button';
    var top = el('div', 'ax-kpi__top'), i = el('span', 'ax-kpi__ic'); i.append(ic(icon, 22)); top.append(i, el('span', 'ax-kpi__l', label));
    b.append(top, el('b', 'ax-kpi__v', String(value)), el('span', 'ax-kpi__n', note));
    b.onclick = function () { S.view = 'all'; S.filter = key; S.sel = null; S.detail = null; drawAll(); }; return b;
  }

  function last7() {
    var days = [], today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 6; i >= 0; i--) { var d = new Date(today); d.setDate(d.getDate() - i); days.push({ d: d, n: 0 }); }
    S.rows.forEach(function (r) {
      var c = new Date(r.created_at); if (isNaN(c)) return; c.setHours(0, 0, 0, 0);
      days.forEach(function (x) { if (x.d.getTime() === c.getTime()) x.n++; });
    });
    return days;
  }

  function barChart() {
    var days = last7(), max = Math.max.apply(null, days.map(function (x) { return x.n; }).concat([1])), W = 340, H = 150, base = 120, bw = 28, gap = (W - 7 * bw) / 8;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'ax-chart', role: 'img', 'aria-label': 'New requests per day, last 7 days: ' + days.map(function (x) { return x.n; }).join(', ') });
    [0.5, 1].forEach(function (f) { svg.append(svgEl('line', { x1: 0, x2: W, y1: base - f * 90, y2: base - f * 90, class: 'ax-grid' })); });
    days.forEach(function (x, i) {
      var h = Math.max(x.n ? 4 : 0, (x.n / max) * 90), px = gap + i * (bw + gap), today = i === 6;
      if (x.n) svg.append(svgEl('rect', { x: px, y: base - h, width: bw, height: h, rx: 7, class: today ? 'ax-bar ax-bar--now' : 'ax-bar' }));
      else svg.append(svgEl('rect', { x: px, y: base - 3, width: bw, height: 3, rx: 1.5, class: 'ax-bar ax-bar--zero' }));
      var v = svgEl('text', { x: px + bw / 2, y: base - h - 6, 'text-anchor': 'middle', class: 'ax-val' }); v.textContent = x.n ? String(x.n) : ''; svg.append(v);
      var l = svgEl('text', { x: px + bw / 2, y: base + 18, 'text-anchor': 'middle', class: 'ax-axis' }); l.textContent = x.d.toLocaleDateString([], { weekday: 'short' }).slice(0, 3); svg.append(l);
    });
    return svg;
  }

  function card(title, icon, sub) {
    var c = el('section', 'ax-card'), h = el('h2', 'ax-card__h'); if (icon) h.append(ic(icon, 18)); h.append(document.createTextNode(title)); c.append(h);
    if (sub) c.append(el('p', 'ax-muted ax-card__s', sub)); return c;
  }

  function serviceMix() {
    var c = card('By service', 'file', 'Where citizens need help most'), tot = S.rows.length || 1, by = {};
    S.rows.forEach(function (r) { var k = r.service || 'none'; by[k] = (by[k] || 0) + 1; });
    var keys = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    if (!keys.length) { c.append(el('div', 'ad-empty', 'No requests yet.')); return c; }
    var list = el('div', 'ax-mix');
    keys.forEach(function (k) {
      var row = el('button', 'ax-mix__row'); row.type = 'button'; row.onclick = function () { if (SERVICE[k]) goto(k); }; var l = el('div', 'ax-mix__l'); l.append(ic(svcIcon(k), 18), el('span', '', svcName(k)), el('b', '', String(by[k])));
      var tr = el('div', 'ax-track'), fill = el('i', 'ax-fill'); fill.style.width = Math.max(4, Math.round(by[k] / tot * 100)) + '%'; tr.append(fill);
      row.append(l, tr); list.append(row);
    });
    c.append(list); return c;
  }

  function pipeline() {
    var c = card('Review pipeline', 'clock', 'Where every request stands');
    if (!S.rows.length) { c.append(el('div', 'ad-empty', 'Nothing in the pipeline yet.')); return c; }
    var bar = el('div', 'ax-stack'); bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', 'Requests by review status');
    REVIEW_ORDER.forEach(function (k) { if (count(k)) { var s = el('i', 'ax-seg ax-seg--' + k); s.style.flexGrow = String(count(k)); s.title = REVIEW[k] + ': ' + count(k); bar.append(s); } });
    var leg = el('ul', 'ax-legend');
    REVIEW_ORDER.forEach(function (k) { var li = el('li'); li.append(el('i', 'ax-dot ax-seg--' + k), el('span', '', REVIEW[k]), el('b', '', String(count(k)))); leg.append(li); });
    c.append(bar, leg); return c;
  }

  function attention() {
    var c = card('Needs your attention', 'ask', 'Requests waiting for a decision or a reply, oldest first');
    var list = S.rows.filter(function (r) { return r.review === 'pending' || r.awaiting_officer; }).sort(function (a, b) { return (a.created_at || '').localeCompare(b.created_at || ''); }).slice(0, 6);
    if (!list.length) { var e = el('div', 'ax-clear'); e.append(ic('approve', 40), el('strong', '', 'All caught up'), el('span', 'ax-muted', 'No requests are waiting for review.')); c.append(e); return c; }
    var ul = el('div', 'ax-queue');
    list.forEach(function (r) {
      var b = el('button', 'ax-q'); b.type = 'button';
      var i = el('span', 'ax-q__ic'); i.append(ic(svcIcon(r.service), 20));
      var m = el('span', 'ax-q__m'); m.append(el('strong', '', svcName(r.service)), el('span', 'ax-muted', r.reference ? 'Ref ' + r.reference : 'Submitted'));
      b.append(i, m, r.awaiting_officer ? el('span', 'ax-wait ax-wait--warn', 'Citizen replied') : el('span', 'ax-wait ax-wait--' + waitTone(r.created_at), 'Waiting ' + span(r.created_at)), el('span', 'ax-q__go', 'Review'));
      b.onclick = function () { S.view = SERVICE[r.service] ? r.service : 'all'; S.filter = 'all'; S.sel = r.case_id; S.detail = null; drawAll(); loadDetail(r.case_id).then(drawDetailOnly).catch(function () {}); };
      ul.append(b);
    });
    c.append(ul); return c;
  }

  function overview() {
    var wrap = el('div', 'ax-page'), op = pendingSorted()[0], n = count('pending'), replies = S.rows.filter(function (r) { return r.awaiting_officer; }).length;
    wrap.append(head(greeting() + ', Officer', new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + (n || replies ? ' · ' + [n ? n + ' to review' : '', replies ? replies + ' citizen repl' + (replies === 1 ? 'y' : 'ies') : ''].filter(Boolean).join(' · ') : ' · nothing waiting'), refreshBtn()));
    if (op) wrap.append(reviewBanner(op));
    var k = el('div', 'ax-kpis');
    k.append(
      kpi('pending', 'Needs review', n, op ? 'Oldest waiting ' + span(op.created_at) : 'Queue is clear', 'hourglass', 'amber'),
      kpi('info_requested', 'Waiting on citizen', count('info_requested'), 'You asked for more info', 'ask', 'blue'),
      kpi('approved', 'Approved', count('approved'), 'Ready for the visit', 'approve', 'green'),
      kpi('all', 'All requests', S.rows.length, count('draft') + ' still being drafted', 'users', 'teal')
    );
    var grid = el('div', 'ax-grid2'), trend = card('New requests', 'clock', 'Last 7 days'); trend.append(barChart());
    grid.append(trend, attention());
    var grid2 = el('div', 'ax-grid2 ax-grid2--even'); grid2.append(serviceMix(), pipeline());
    wrap.append(k, grid, grid2); return wrap;
  }

  // ---------- requests ----------
  function tabs() {
    var t = el('div', 'ax-tabs'); t.setAttribute('role', 'tablist');
    [['all', 'All', rowsScoped().length]].concat(REVIEW_ORDER.map(function (k) { return [k, REVIEW[k], count(k)]; })).forEach(function (x) {
      var b = el('button', 'ax-tab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', S.filter === x[0] ? 'true' : 'false');
      b.append(document.createTextNode(x[1]), el('em', '', String(x[2])));
      b.onclick = function () { S.filter = x[0]; drawListOnly(); }; t.append(b);
    });
    return t;
  }

  function listPanel() {
    var p = el('section', 'ax-list'); p.setAttribute('aria-label', 'Requests');
    var tools = el('div', 'ax-tools'), q = el('input', 'ax-search'); q.type = 'search'; q.placeholder = 'Search reference, service or ID'; q.value = S.q; q.setAttribute('aria-label', 'Search requests');
    q.oninput = function () { S.q = q.value; drawRows(); };
    var sel = el('select', 'ax-select'); sel.setAttribute('aria-label', 'Filter by service');
    [['all', 'All services']].concat(Object.keys(SERVICE).map(function (k) { return [k, SERVICE[k]]; })).forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; if (S.svc === o[0]) op.selected = true; sel.append(op); });
    sel.onchange = function () { S.svc = sel.value; drawRows(); };
    if (scope()) tools.append(q); else tools.append(q, sel);
    var tb = el('div'); tb.id = 'ax-tabs'; tb.append(tabs());
    var rows = el('div', 'ax-rows'); rows.id = 'ax-rows';
    p.append(tools, tb, rows); return p;
  }

  function drawRows() {
    var rows = document.getElementById('ax-rows'); if (!rows) return;
    rows.textContent = '';
    var list = visible();
    if (!list.length) {
      var e = el('div', 'ad-empty'); e.append(ic('inbox', 36), el('p', '', S.rows.length ? 'No requests match these filters.' : 'No requests yet. They appear here as citizens start errands.')); rows.append(e); return;
    }
    list.forEach(function (r) {
      var b = el('button', 'ax-row'); b.type = 'button'; b.setAttribute('aria-current', S.sel === r.case_id ? 'true' : 'false');
      var i = el('span', 'ax-row__ic'); i.append(ic(svcIcon(r.service), 20));
      var mid = el('span', 'ax-row__m'), t = el('span', 'ax-row__t'); t.append(el('strong', '', svcName(r.service)), pill(r.review));
      mid.append(t, el('span', 'ax-muted', (r.reference || (r.submitted ? 'Submitted' : 'Draft')) + ' · ' + ago(r.created_at)));
      if (r.awaiting_officer) { var rp = el('span', 'ax-reply-dot'); rp.append(ic('ask', 12), document.createTextNode('Citizen replied')); mid.append(rp); }
      b.append(i, mid); b.onclick = function () { select(r.case_id); }; rows.append(b);
    });
  }
  function drawListOnly() { var t = document.getElementById('ax-tabs'); if (t) { t.textContent = ''; t.append(tabs()); } drawRows(); }

  var SEC_IC = { 'Officer checklist': 'approve', Application: 'file', Documents: 'idcard', Progress: 'clock', Conversation: 'ask', 'Earlier replies': 'mail' };
  function section(title) { var s = el('section', 'ad-sec'), h = el('h3', 'ad-h'); if (SEC_IC[title]) h.append(ic(SEC_IC[title], 18)); h.append(title); s.append(h); return s; }
  function fact(label, value, tone) { var f = el('div', 'ax-fact' + (tone ? ' ax-fact--' + tone : '')); f.append(el('span', '', label), el('b', '', value)); return f; }

  // Plain-language "what do I do now?" for the open request
  // Email the approved documents (PDF) to the signed-in citizen
  function docBox(d) {
    var box = el('section', 'ax-send');
    box.append(el('h3', '', 'Send documents to the citizen'));
    var hasEmail = !!(d.applicant && d.applicant.email);
    var ok = d.review === 'approved' && hasEmail;
    var hint = ok ? 'Email a PDF to ' + d.applicant.email + '. Each email is recorded in the audit log.'
      : d.review !== 'approved' ? 'Approve the request first. Documents can be sent after approval.'
      : 'This is a guest request with no email address, so documents cannot be emailed.';
    box.append(el('p', 'ax-muted', hint));
    var acts = el('div', 'ad-actions'), err = el('p', 'ad-err');
    err.setAttribute('role', 'alert');
    [['pass', 'One-Trip Pass (PDF)', 'mail'], ['form', 'Application summary (PDF)', 'file']].forEach(function (x) {
      var b = el('button', 'ek-btn ek-btn--soft');
      b.type = 'button';
      b.append(ic(x[2], 18), document.createTextNode(x[1]));
      b.disabled = !ok;
      b.onclick = function () {
        b.disabled = true; err.textContent = '';
        api('/api/admin/requests/' + encodeURIComponent(d.case_id) + '/send-document', { method: 'POST', body: { document: x[0] } })
          .then(function () { toast('Emailed to ' + d.applicant.email); })
          .catch(function (e) { if (e.message !== 'auth') err.textContent = e.message; })
          .then(function () { b.disabled = !ok; });
      };
      acts.append(b);
    });
    box.append(acts, err);
    return box;
  }

  function nextStep(d) {
    if (!d.submitted) return { tone: 'todo', icon: 'clock', title: 'Waiting for the citizen', text: 'They have not submitted this request yet, so there is nothing to decide.' };
    if (d.awaiting_officer) return { tone: 'attention', icon: 'ask', title: 'The citizen replied', text: 'Read their new message in the conversation below, then decide.', action: 'Go to decision' };
    if (d.review === 'pending') return { tone: 'attention', icon: 'ask', title: 'Needs your decision', text: 'Check the documents and the officer checklist, then approve, ask for more information or reject.', action: 'Go to decision' };
    if (d.review === 'info_requested') return { tone: 'todo', icon: 'clock', title: 'Waiting for the citizen', text: 'You asked for more information. The citizen has been told what to send.' };
    if (d.review === 'approved') return { tone: 'done', icon: 'approve', title: 'Approved', text: 'The citizen has been told the request is approved.' };
    if (d.review === 'rejected') return { tone: 'done', icon: 'reject', title: 'Rejected', text: 'The citizen has been told, with your reason.' };
    return { tone: 'todo', icon: 'clock', title: 'Draft', text: 'The citizen is still working on this request.' };
  }
  function nextCard(d) {
    var n = nextStep(d), c = el('section', 'ax-next ax-next--' + n.tone), body = el('div', 'ax-next__b');
    c.setAttribute('role', 'status');
    c.append(ic(n.icon, 22));
    body.append(el('strong', '', n.title), el('span', 'ax-muted', n.text));
    c.append(body);
    if (n.action) {
      var go = el('button', 'ek-btn ek-btn--primary ek-btn--sm', n.action); go.type = 'button';
      go.onclick = function () { var r = document.querySelector('#ax-detail .ax-reply'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      c.append(go);
    }
    return c;
  }

  function reviewBanner(op) {
    var b = el('section', 'ax-banner');
    b.append(ic('ask', 22));
    var t = el('div'); t.append(el('strong', '', 'Next: review the oldest request'), el('span', 'ax-muted', svcName(op.service) + ' · waiting ' + span(op.created_at)));
    var go = el('button', 'ek-btn ek-btn--primary ek-btn--sm', 'Review now'); go.type = 'button';
    go.onclick = function () { S.view = SERVICE[op.service] ? op.service : 'all'; S.filter = 'all'; S.sel = op.case_id; S.detail = null; drawAll(); select(op.case_id); };
    b.append(t, go);
    return b;
  }

  function detailPanel() {
    var p = el('section', 'ax-detail'); p.id = 'ax-detail'; p.setAttribute('aria-live', 'polite');
    var d = S.detail;
    if (!d && S.sel) { var ld = el('div', 'ax-pick'); ld.append(ic('clock', 44), el('strong', '', 'Loading this request…'), el('span', 'ax-muted', 'One moment while we fetch the details.')); p.append(ld); return p; }
    if (!d) { var em = el('div', 'ax-pick'); em.append(ic('inbox', 52), el('strong', '', 'Select a request'), el('span', 'ax-muted', 'Pick a request on the left to see its documents, conversation and decision buttons.')); p.append(em); return p; }

    var top = el('div', 'ax-dhead'), i = el('span', 'ax-dhead__ic'); i.append(ic(svcIcon(d.service), 30));
    var tt = el('div', 'ax-dhead__t'); tt.append(el('h2', '', svcName(d.service)));
    var ref = el('div', 'ax-ref');
    ref.append(pill(d.review), el('span', 'ax-muted', d.reference ? 'Ref ' + d.reference : 'Not submitted yet'));
    if (d.reference) {
      var cp = el('button', 'ax-copy', 'Copy'); cp.type = 'button';
      cp.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(d.reference) : Promise.reject()).then(function () { toast('Reference copied'); }, function () { toast('Copy is not available here', true); }); };
      ref.append(cp);
    }
    tt.append(ref); top.append(i, tt); p.append(top);
    p.append(nextCard(d));

    var facts = el('div', 'ax-facts');
    facts.append(
      fact('Started', ago(d.created_at)),
      fact('Documents', d.documents ? (d.documents_ok ? d.documents + ' · all clear' : d.documents + ' · check needed') : 'None yet', d.documents ? (d.documents_ok ? 'ok' : 'bad') : ''),
      fact('Applicant', d.applicant ? d.applicant.name + (d.applicant.phone ? ' · ' + d.applicant.phone : '') : 'Guest (no account)'),
      fact('Language', (d.language || 'en').toUpperCase()),
      fact('Visit', d.appointment ? String(d.appointment.datetime) : (d.when || 'Not booked'))
    ); p.append(facts);

    var info = section('Application'), dl = el('dl', 'ad-kv'), form = d.form || {}, keys = Object.keys(form);
    keys.forEach(function (k) { var v = form[k]; dl.append(el('dt', '', k.replace(/_/g, ' ')), el('dd', '', typeof v === 'object' ? JSON.stringify(v) : String(v))); });
    if (d.appointment) dl.append(el('dt', '', 'appointment'), el('dd', '', d.appointment.office + ' · ' + d.appointment.datetime));
    if (!keys.length && !d.appointment) dl.append(el('dt', '', 'details'), el('dd', '', 'Nothing collected yet'));
    info.append(dl); p.append(info);

    var cfg = SVC_INFO[d.service];
    if (cfg) {
      var ck = section('Officer checklist'), cl = el('ul', 'ax-check'), detAll = Object.keys(d.documents_detail || {});
      cfg.docs.forEach(function (x) {
        var hit = detAll.filter(function (k) { return x[1].some(function (w) { return k.toLowerCase().indexOf(w) !== -1; }); })[0], ok = hit && d.documents_detail[hit].ok;
        var li = el('li', 'ax-check__i ax-check__i--' + (hit ? (ok ? 'ok' : 'bad') : 'todo'));
        li.append(ic(hit ? (ok ? 'check' : 'close') : 'clock', 16), el('span', '', x[0]), el('em', '', hit ? (ok ? 'Looks good' : 'Needs a retake') : 'Not uploaded'));
        cl.append(li);
      });
      ck.append(cl); p.append(ck);
    }
    var docs = section('Documents'), dd = el('div', 'ad-docs'), det = d.documents_detail || {}, dk = Object.keys(det);
    if (!dk.length) dd.append(el('div', 'ad-empty', 'No documents uploaded yet.'));
    dk.forEach(function (k) {
      var v = det[k] || {}, row = el('div', 'ad-doc');
      row.append(el('span', '', nice(k) + (v.issue || v.reason ? ' · ' + (v.issue || v.reason) : '')), el('span', 'ad-pill ' + (v.ok ? 'ad-pill--ok' : 'ad-pill--bad'), v.ok ? 'Looks good' : 'Needs a retake'));
      dd.append(row);
    });
    docs.append(dd); p.append(docs);

    var steps = section('Progress'), tl = el('ol', 'ax-timeline');
    (d.steps || []).forEach(function (s) { var li = el('li', 'ax-tl ax-tl--' + (s.status === 'done' ? 'done' : 'todo')); li.append(el('i', 'ax-tl__dot'), el('span', '', nice(s.name)), el('em', '', STEP[s.status] || s.status)); tl.append(li); });
    if (!(d.steps || []).length) tl.append(el('li', 'ax-muted', 'No steps recorded.'));
    steps.append(tl); p.append(steps);

    var conv = section('Conversation'), log = el('div', 'ad-log');
    if (!(d.messages || []).length) log.append(el('div', 'ad-empty', 'No messages.'));
    (d.messages || []).forEach(function (m) { log.append(el('div', 'ad-msg ad-msg--' + (m.role === 'user' ? 'user' : 'assistant'), m.content)); });
    conv.append(log); p.append(conv);

    var hist = (d.review_detail && d.review_detail.history) || [];
    if (hist.length) {
      var hs = section('Earlier replies'), ul = el('ol', 'ax-timeline');
      hist.slice().reverse().forEach(function (e) {
        var li = el('li', 'ax-tl ax-tl--done');
        li.append(el('i', 'ax-tl__dot'), el('span', '', (REVIEW[{ approve: 'approved', reject: 'rejected', request_info: 'info_requested' }[e.action]] || e.action) + (e.note ? ': ' + e.note : '')), el('em', '', when(e.at))); ul.append(li);
      });
      hs.append(ul); p.append(hs);
    }
    p.append(chatPanel(d), replyBox(d), docBox(d)); return p;
  }

  // ---------- chat with the citizen ----------
  var REASONS = ['Blurry photo', 'Wrong document', 'Expired', 'Name does not match', 'Part is cut off'];
  function hmIso(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }

  function threadBubble(m) {
    var b = el('div', 'ax-bub ax-bub--' + (m.sender === 'officer' ? 'me' : 'them') + (m.kind === 'document_issue' ? ' ax-bub--issue' : ''));
    if (m.kind === 'document_issue') { var tag = el('div', 'ax-bub__tag'); tag.append(ic('ask', 14), document.createTextNode('Document problem: ' + (m.doc || 'document'))); b.append(tag); }
    b.append(el('div', 'ax-bub__t', m.body), el('div', 'ax-bub__at', (m.sender === 'officer' ? 'You' : 'Citizen') + ' · ' + hmIso(m.at)));
    return b;
  }
  function drawThread() {
    var log = document.getElementById('ax-thread'); if (!log) return;
    var near = log.scrollHeight - log.scrollTop - log.clientHeight < 80, rendered = Number(log.getAttribute('data-n') || 0);
    if (rendered === S.thread.length && log.childNodes.length) return;
    log.textContent = ''; log.setAttribute('data-n', String(S.thread.length));
    if (!S.thread.length) { log.append(el('div', 'ad-empty', 'No messages yet. Say hello, or flag a problem with a document and the citizen is told straight away.')); return; }
    S.thread.forEach(function (m) { log.append(threadBubble(m)); });
    if (near || rendered === 0) log.scrollTop = log.scrollHeight;
  }
  function loadThread(id) {
    return api('/api/admin/requests/' + encodeURIComponent(id) + '/thread').then(function (r) { if (S.sel === id) { S.thread = r.messages; drawThread(); } });
  }

  function chatPanel(d) {
    var box = el('section', 'ax-chat'), h = el('h3', 'ax-chat__h'); h.append(ic('ask', 18), document.createTextNode('Chat with the citizen'));
    box.append(h, el('p', 'ax-muted', 'Quick messages, for example when a document has a problem. The citizen sees them straight away in their Officer messages.'));
    var log = el('div', 'ax-thread'); log.id = 'ax-thread'; log.setAttribute('aria-live', 'polite'); box.append(log);
    var issue = false, doc = '', ta = el('textarea'); ta.rows = 2; ta.maxLength = 1000; ta.placeholder = 'Write a message to the citizen';
    ta.setAttribute('aria-label', 'Message to the citizen');
    var panel = el('div', 'ax-flag'); panel.hidden = true;
    var docs = [], seen = {};
    Object.keys(d.documents_detail || {}).map(nice).concat(((SVC_INFO[d.service] || {}).docs || []).map(function (x) { return x[0]; }), ['Other document']).forEach(function (n) { if (!seen[n]) { seen[n] = 1; docs.push(n); } });
    var sel = el('select', 'ax-select'); sel.setAttribute('aria-label', 'Which document has the problem');
    docs.forEach(function (n) { var o = el('option', '', n); o.value = n; sel.append(o); }); doc = docs[0];
    sel.onchange = function () { doc = sel.value; };
    var rs = el('div', 'ax-chips'); rs.append(el('span', 'ax-muted', 'What is wrong?'));
    REASONS.forEach(function (r) { var c = el('button', 'ax-chip', r); c.type = 'button'; c.onclick = function () { ta.value = r + '. Please upload a new photo of your ' + doc + '.'; ta.focus(); }; rs.append(c); });
    panel.append(el('label', 'ax-muted', 'Document'), sel, rs);
    var flag = el('button', 'ax-flagbtn'); flag.type = 'button'; flag.append(ic('ask', 16), document.createTextNode('Flag a document problem')); flag.setAttribute('aria-pressed', 'false');
    flag.onclick = function () { issue = !issue; panel.hidden = !issue; flag.setAttribute('aria-pressed', issue ? 'true' : 'false'); if (issue && !ta.value) ta.value = ''; };
    var err = el('p', 'ad-err'); err.setAttribute('role', 'alert');
    var send = el('button', 'ek-btn ek-btn--primary ek-btn--sm', 'Send message'); send.type = 'button';
    send.onclick = function () {
      var body = ta.value.trim(); err.textContent = '';
      if (!body) { err.textContent = 'Write a message first.'; ta.focus(); return; }
      send.disabled = true;
      api('/api/admin/requests/' + encodeURIComponent(S.sel) + '/thread', { method: 'POST', body: { body: body, kind: issue ? 'document_issue' : 'chat', doc: issue ? doc : '' } })
        .then(function (r) { S.thread = r.messages; ta.value = ''; drawThread(); toast(issue ? 'Document problem sent. The citizen is told straight away.' : 'Message sent.'); issue = false; panel.hidden = true; flag.setAttribute('aria-pressed', 'false'); return load(); })
        .then(function () { var lv = document.getElementById('ax-live'); if (lv) lv.lastChild.textContent = 'Live · updated ' + hm(S.loadedAt); })
        .catch(function (e) { if (e.message !== 'auth') err.textContent = e.message; })
        .then(function () { send.disabled = false; });
    };
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send.click(); } });
    var row = el('div', 'ax-chat__row'); row.append(flag, send);
    box.append(panel, ta, err, row);
    setTimeout(drawThread, 0);
    return box;
  }

  function replyBox(d) {
    var box = el('div', 'ax-reply'); box.append(el('h3', '', 'Reply to the citizen'));
    var f = el('label', 'ad-field', 'Message (required to reject or ask for more info)'), ta = el('textarea'); ta.maxLength = 1000; ta.placeholder = 'Explain clearly what happened or what they need to do next.'; f.append(ta);
    var chips = el('div', 'ax-chips'); chips.append(el('span', 'ax-muted', 'Quick replies'));
    var own = ((SVC_INFO[d.service] || {}).quick || []).concat(QUICK);
    own.forEach(function (q) { var c = el('button', 'ax-chip', q[0]); c.type = 'button'; c.onclick = function () { ta.value = q[1]; ta.focus(); }; chips.append(c); });
    var err = el('p', 'ad-err'); err.setAttribute('role', 'alert');
    var acts = el('div', 'ad-actions');
    function btn(cls, label, action, icon) { var b = el('button', 'ek-btn ' + cls); b.type = 'button'; b.append(ic(icon, 18), document.createTextNode(label)); b.onclick = function () { send(action, ta.value, err, acts, ta); }; acts.append(b); return b; }
    var ap = btn('ad-btn-approve', 'Approve', 'approve', 'approve');
    btn('ek-btn--soft', 'Ask for more info', 'request_info', 'ask');
    var rj = btn('ad-btn-reject', 'Reject', 'reject', 'reject');
    if (!d.submitted) { ap.disabled = true; rj.disabled = true; ap.title = rj.title = 'The citizen has not submitted this request yet'; box.append(el('p', 'ax-muted', 'Approve and reject unlock once the citizen submits.')); }
    box.append(f, chips, err, acts); return box;
  }

  function send(action, note, err, acts, ta) {
    note = note.trim(); err.textContent = '';
    if ((action === 'reject' || action === 'request_info') && !note) { err.textContent = 'Write a short message so the citizen knows what to do next.'; ta.focus(); return; }
    if (action === 'reject' && !confirm('Reject this request? The citizen will see your message.')) return;
    acts.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    api('/api/admin/requests/' + encodeURIComponent(S.sel) + '/respond', { method: 'POST', body: { action: action, note: note } })
      .then(function () { toast(action === 'approve' ? 'Approved. The citizen can see it.' : action === 'reject' ? 'Rejected. The citizen can see your message.' : 'Message sent to the citizen.'); return Promise.all([load(), loadDetail(S.sel)]); })
      .then(drawAll)
      .catch(function (e) { if (e.message === 'auth') return; err.textContent = e.message; acts.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); });
  }

  function select(id) { S.sel = id; S.thread = []; drawRows(); loadDetail(id).then(function () { drawDetailOnly(); return loadThread(id); }).catch(function (e) { if (e.message !== 'auth') toast(e.message, true); }); }
  function drawDetailOnly() {
    var old = document.getElementById('ax-detail'); if (!old) return;
    var n = detailPanel(); old.replaceWith(n);
    var sp = document.querySelector('.ax-split'); if (sp) sp.classList.toggle('ax-split--open', !!S.detail);
    if (S.detail && window.matchMedia('(max-width: 979px)').matches) n.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function serviceBanner(sc) {
    var cfg = SVC_INFO[sc], b = el('section', 'ax-svc');
    var i = el('span', 'ax-svc__ic'); i.append(ic(svcIcon(sc), 34));
    var t = el('div', 'ax-svc__t'); t.append(el('h2', '', svcName(sc)), el('p', 'ax-muted', cfg.blurb));
    var chk = el('ul', 'ax-svc__docs'); cfg.docs.forEach(function (x) { var li = el('li'); li.append(ic('check', 14), document.createTextNode(x[0])); chk.append(li); });
    t.append(el('p', 'ax-svc__l', 'Documents to check'), chk);
    var tiles = el('div', 'ax-tiles');
    [['pending', 'Needs review', 'amber'], ['info_requested', 'Waiting on citizen', 'blue'], ['approved', 'Approved', 'green'], ['rejected', 'Rejected', 'red']].forEach(function (x) {
      var bt = el('button', 'ax-tile ax-tile--' + x[2]); bt.type = 'button'; bt.setAttribute('aria-pressed', S.filter === x[0] ? 'true' : 'false');
      bt.append(el('b', '', String(count(x[0]))), el('span', '', x[1]));
      bt.onclick = function () { S.filter = S.filter === x[0] ? 'all' : x[0]; drawAll(); }; tiles.append(bt);
    });
    b.append(i, t, tiles); return b;
  }

  function requests() {
    var sc = scope(), wrap = el('div', 'ax-page ax-page--wide');
    wrap.append(head(sc ? svcName(sc) + ' desk' : 'All requests', sc ? rowsScoped().length + ' request' + (rowsScoped().length === 1 ? '' : 's') + ' in this service' : 'Every errand across all services.', refreshBtn()));
    if (sc) wrap.append(serviceBanner(sc));
    var split = el('div', 'ax-split' + (S.detail ? ' ax-split--open' : '')); split.append(listPanel(), detailPanel());
    wrap.append(split); return wrap;
  }

  // ---------- frame ----------
  function drawAll() {
    var app = el('div', 'ax'), body = el('div', 'ax-body'), main = el('main', 'ax-main'); main.id = 'ax-main';
    main.append(S.view === 'overview' ? overview() : requests());
    body.append(main); app.append(sidebar(), body);
    var y = window.scrollY; root.textContent = ''; root.append(app);
    if (S.view !== 'overview') drawRows(); window.scrollTo(0, y);
  }

  function start() {
    drawAll(); startChatPoll(); clearInterval(S.timer);
    if (!S.keysBound) {
      S.keysBound = true;
      document.addEventListener('keydown', function (e) {
        var tag = (document.activeElement && document.activeElement.tagName) || '';
        if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) {
          var s = document.querySelector('.ax-search');
          if (s) { e.preventDefault(); s.focus(); }
        }
      });
    }
    S.timer = setInterval(function () {
      if (document.hidden) return;
      load().then(function () {
        var lv = document.getElementById('ax-live'); if (lv) lv.lastChild.textContent = 'Live · updated ' + hm(S.loadedAt);
        var sb = document.querySelector('.ax-side'); if (sb) sb.replaceWith(sidebar());
        if (S.view === 'overview') { var m = document.getElementById('ax-main'); if (m) { m.textContent = ''; m.append(overview()); } }
        else drawListOnly();
      }).catch(function () {});
    }, 10000);
  }

  function startChatPoll() {
    clearInterval(S.chatTimer);
    S.chatTimer = setInterval(function () {
      if (document.hidden || !S.sel || S.view === 'overview' || !S.token) return;
      loadThread(S.sel).catch(function () {});
    }, 4000);
  }

  if (S.token) { load().then(start).catch(function (e) { if (e.message !== 'auth') renderLogin('Could not reach the backend at ' + API + '. Is it running?'); }); }
  else renderLogin('');
})();
