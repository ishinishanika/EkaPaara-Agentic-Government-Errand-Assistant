(function () {
  'use strict';
  // Thin client for the EkaPaara FastAPI backend. Every call resolves to null when the
  // backend is unreachable, so the UI silently falls back to its built-in simulation.
  var params = new URLSearchParams(window.location.search);
  var BASE = (params.get('api') || window.EKAPAARA_API || 'http://localhost:8000').replace(/\/$/, '');
  var TIMEOUT_MS = 3000;

  function call(method, path, body) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    return fetch(BASE + path, {
      method: method,
      headers: Object.assign(body ? { 'Content-Type': 'application/json' } : {}, window.EkaAccount && window.EkaAccount.authHeader ? window.EkaAccount.authHeader() : {}),
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (v) { clearTimeout(timer); return v; });
  }

  // Lazily creates the backend case that mirrors a UI session.
  function ensureCase(session, lang) {
    if (session.backendCaseId) return Promise.resolve(session.backendCaseId);
    return call('POST', '/api/cases', { language: lang }).then(function (r) {
      if (r && r.case_id) session.backendCaseId = r.case_id;
      if (r && r.case_id) window.EkaCaseId = r.case_id;
      return session.backendCaseId || null;
    });
  }

  function withCase(session, lang, fn) {
    return ensureCase(session, lang).then(function (cid) { return cid ? fn(cid) : null; });
  }

  window.EkaPaaraApi = {
    base: BASE,
    validateDoc: function (session, lang, filename) {
      return withCase(session, lang, function (cid) {
        return call('POST', '/api/cases/' + cid + '/documents', { doc_type: 'degree_certificate', filename: filename });
      });
    },
    prepare: function (session, lang, service, form) {
      return withCase(session, lang, function (cid) {
        return call('POST', '/api/cases/' + cid + '/prepare', { service: service, form: form });
      });
    },
    approve: function (session) {
      if (!session.backendCaseId) return Promise.resolve(null);
      return call('POST', '/api/cases/' + session.backendCaseId + '/approve');
    },
    passQrUrl: function (session) {
      return session.backendCaseId ? BASE + '/api/cases/' + session.backendCaseId + '/pass.png' : null;
    },
    sendVoice: function (session, lang, audioBlob, filename) {
      return withCase(session, lang, function (cid) {
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, 15000);
        var fd = new FormData();
        fd.append('file', audioBlob, filename || 'voice-note.webm');
        fd.append('language', lang || 'en');
        var headers = window.EkaAccount && window.EkaAccount.authHeader ? window.EkaAccount.authHeader() : {};
        return fetch(BASE + '/api/cases/' + cid + '/voice', {
          method: 'POST',
          headers: headers,
          body: fd,
          signal: ctrl.signal,
        })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (body) {
              return r.ok ? { ok: true, data: body } : { ok: false, error: body.detail || 'Voice upload failed' };
            });
          })
          .catch(function () { return null; })
          .then(function (v) { clearTimeout(timer); return v; });
      });
    },
  };
})();
