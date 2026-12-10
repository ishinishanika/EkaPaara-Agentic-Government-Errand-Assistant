from tests.test_flow import c, H, new_case
from tests.test_email import _signed_in_submitted_case
from app import db, mailer


def _admin(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-admin-token")


def _capture(monkeypatch, result="sent"):
    sent = []
    monkeypatch.setattr(mailer, "send_email", lambda msg: (sent.append(msg) if msg["Subject"] != "Welcome to OnePath" else None, result)[1])
    return sent


def _attachments(msg):
    return [p for p in msg.iter_attachments()]


def test_approved_request_emails_the_pass_as_a_pdf(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = _signed_in_submitted_case("pdf-mail@example.com")
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"})
    r = c.post(f"/api/admin/requests/{cid}/send-document", headers=H, json={"document": "pass"})
    assert r.status_code == 200, r.text
    msg = sent[-1]
    assert msg["To"] == "pdf-mail@example.com"
    assert msg["Subject"].startswith("Your OnePath One-Trip Pass")
    att = _attachments(msg)
    assert len(att) == 1 and att[0].get_content_type() == "application/pdf"
    assert att[0].get_payload(decode=True).startswith(b"%PDF")
    assert any(e["action"] == "document_emailed" for e in db.store().select("audit_log", {"case_id": cid}))


def test_form_summary_can_be_sent_too(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = _signed_in_submitted_case("form-mail@example.com")
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"})
    r = c.post(f"/api/admin/requests/{cid}/send-document", headers=H, json={"document": "form"})
    assert r.status_code == 200, r.text
    assert _attachments(sent[-1])[0].get_payload(decode=True).startswith(b"%PDF")


def test_document_cannot_be_sent_before_approval(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = _signed_in_submitted_case("early-mail@example.com")
    r = c.post(f"/api/admin/requests/{cid}/send-document", headers=H, json={"document": "pass"})
    assert r.status_code == 409 and sent == []


def test_guest_request_cannot_be_emailed(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = new_case()
    for text in ("I need my university transcript", "University of Colombo", "2022"):
        c.post(f"/api/cases/{cid}/chat", json={"text": text, "files": []})
    for f in ("nic.jpg", "receipt.jpg"):
        c.post(f"/api/cases/{cid}/chat", json={"text": "", "files": [f]})
    c.post(f"/api/cases/{cid}/chat", json={"text": "YES", "files": []})
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"})
    r = c.post(f"/api/admin/requests/{cid}/send-document", headers=H, json={"document": "pass"})
    assert r.status_code == 409 and sent == []


def test_failed_send_is_reported_to_the_officer(monkeypatch):
    _admin(monkeypatch)
    _capture(monkeypatch, result="failed")
    cid = _signed_in_submitted_case("fail-doc@example.com")
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"})
    r = c.post(f"/api/admin/requests/{cid}/send-document", headers=H, json={"document": "pass"})
    assert r.status_code == 503 and "not sent" in r.json()["detail"]


def test_send_document_requires_admin_token(monkeypatch):
    _admin(monkeypatch)
    cid = new_case()
    assert c.post(f"/api/admin/requests/{cid}/send-document", json={"document": "pass"}).status_code == 401
