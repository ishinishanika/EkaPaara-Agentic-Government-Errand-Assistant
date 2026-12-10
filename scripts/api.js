(function () {
  'use strict';
  // Thin client for the OnePath FastAPI backend. Every call resolves to null when the
  // backend is unreachable, so the UI silently falls back to its built-in simulation.
  var params = new URLSearchParams(window.location.search);
  var BASE = (params.get('api') || window.EKAPAARA_API || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8000' : 'https://onepath-9rc2.onrender.com')).replace(/\/$/, '');
  var TIMEOUT_MS = 3000;

  function call(method, path, body, timeoutMs) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || TIMEOUT_MS);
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
    if (session.backendCaseId) {
      window.EkaCaseId = session.backendCaseId;
      return Promise.resolve(session.backendCaseId);
    }
    return call('POST', '/api/cases', { language: lang }).then(function (r) {
      if (r && r.case_id) {
        session.backendCaseId = r.case_id;
        window.EkaCaseId = r.case_id;
      }
      return session.backendCaseId || null;
    });
  }

  function withCase(session, lang, fn) {
    return ensureCase(session, lang).then(function (cid) { return cid ? fn(cid) : null; });
  }

  window.EkaPaaraApi = {
    base: BASE,
    ensureCase: ensureCase,
    chat: function (session, lang, text, files) {
      return withCase(session, lang, function (cid) {
        return call('POST', '/api/cases/' + cid + '/chat', {
          text: text || '',
          files: files || [],
          language: lang || 'en',
        }, 15000);
      });
    },
    getCase: function (cid) {
      if (!cid) return Promise.resolve(null);
      return call('GET', '/api/cases/' + cid);
    },
    validateDoc: function (session, lang, fileOrName, docType) {
      var payload = typeof fileOrName === 'string'
        ? { doc_type: docType || 'auto', filename: fileOrName }
        : {
            doc_type: docType || 'auto',
            filename: (fileOrName && fileOrName.filename) || '',
            image_b64: (fileOrName && fileOrName.image_b64) || '',
            mime: (fileOrName && fileOrName.mime) || '',
          };
      return withCase(session, lang, function (cid) {
        return call('POST', '/api/cases/' + cid + '/documents', payload, 20000);
      });
    },
    prepare: function (session, lang, service, form) {
      return withCase(session, lang, function (cid) {
        return call('POST', '/api/cases/' + cid + '/prepare', { service: service, form: form }, 8000);
      });
    },
    approve: function (session) {
      if (!session.backendCaseId) return Promise.resolve(null);
      return call('POST', '/api/cases/' + session.backendCaseId + '/approve', null, 8000);
    },
    passQrUrl: function (session) {
      return session.backendCaseId ? BASE + '/api/cases/' + session.backendCaseId + '/pass.png' : null;
    },
    passPdfUrl: function (session) {
      return session.backendCaseId ? BASE + '/api/cases/' + session.backendCaseId + '/pass.pdf' : null;
    },
    formPdfUrl: function (session) {
      return session.backendCaseId ? BASE + '/api/cases/' + session.backendCaseId + '/form.pdf' : null;
    },
    subscribeEvents: function (session, onUpdate) {
      if (!session.backendCaseId || typeof EventSource === 'undefined') return null;
      var es = new EventSource(BASE + '/api/cases/' + session.backendCaseId + '/events');
      es.onmessage = function (ev) {
        try {
          var data = JSON.parse(ev.data);
          if (onUpdate) onUpdate(data);
        } catch (e) {}
      };
      es.onerror = function () {
        // Let browser reconnect or stop cleanly on close
      };
      return es;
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
