from tests.test_flow import c, H, new_case
from app import db, mailer

NAME_EMAIL = "mailtest@example.com"


def _admin(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-admin-token")


def _signed_in_submitted_case(email):
    """A case made while signed in (so it has an applicant email), then submitted."""
    tok = c.post("/api/auth/signup", json={
        "full_name": "Mail Tester", "email": email, "phone": "0771234567", "nic": "",
        "password": "Kandy2024Tea", "accept_terms": True,
    }).json()["token"]
    cid = c.post("/api/cases", json={"language": "en"}, headers={"Authorization": "Bearer " + tok}).json()["case_id"]
    for text in ("I need my university transcript", "University of Colombo", "2022"):
        c.post(f"/api/cases/{cid}/chat", json={"text": text, "files": []})
    for f in ("nic.jpg", "receipt.jpg"):
        c.post(f"/api/cases/{cid}/chat", json={"text": "", "files": [f]})
    c.post(f"/api/cases/{cid}/chat", json={"text": "YES", "files": []})
    return cid


def _capture(monkeypatch, result="sent"):
    sent = []

    def fake(msg):
        if msg["Subject"] != "Welcome to OnePath":   # account welcome emails are not decision emails
            sent.append(msg)
        return result

    monkeypatch.setattr(mailer, "send_email", fake)
    return sent


def test_approval_emails_the_signed_in_citizen(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = _signed_in_submitted_case("approve-mail@example.com")
    r = c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve", "note": "All clear."})
    assert r.status_code == 200
    assert len(sent) == 1
    msg = sent[0]
    assert msg["To"] == "approve-mail@example.com"
    assert msg["Subject"] == "Your OnePath request has been approved"
    body = msg.get_body(("plain",)).get_content()
    assert "Hello Mail" in body and "University transcript" in body and "All clear." in body
    assert "OP-TR-" in body  # the submission reference is in the email
    assert any(e["action"] == "email_sent" for e in db.store().select("audit_log", {"case_id": cid}))


def test_reject_and_request_info_emails_use_their_own_subject(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = _signed_in_submitted_case("reject-mail@example.com")
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "request_info", "note": "Send a clearer NIC."})
    c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "reject", "note": "Photo too dark."})
    assert [m["Subject"] for m in sent] == [
        "OnePath needs more information for your request",
        "Your OnePath request was not approved",
    ]


def test_guest_request_is_not_emailed(monkeypatch):
    _admin(monkeypatch)
    sent = _capture(monkeypatch)
    cid = new_case()
    for text in ("I need my university transcript", "University of Colombo", "2022"):
        c.post(f"/api/cases/{cid}/chat", json={"text": text, "files": []})
    for f in ("nic.jpg", "receipt.jpg"):
        c.post(f"/api/cases/{cid}/chat", json={"text": "", "files": [f]})
    c.post(f"/api/cases/{cid}/chat", json={"text": "YES", "files": []})
    assert c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"}).status_code == 200
    assert sent == []
    assert any(e["action"] == "email_skipped" for e in db.store().select("audit_log", {"case_id": cid}))


def test_failed_email_does_not_block_the_decision(monkeypatch):
    _admin(monkeypatch)
    _capture(monkeypatch, result="failed")
    cid = _signed_in_submitted_case("fail-mail@example.com")
    r = c.post(f"/api/admin/requests/{cid}/respond", headers=H, json={"action": "approve"})
    assert r.status_code == 200 and r.json()["review"]["status"] == "approved"
    assert any(e["action"] == "email_failed" for e in db.store().select("audit_log", {"case_id": cid}))


def test_send_is_skipped_without_smtp_settings(monkeypatch):
    monkeypatch.delenv("SMTP_USER", raising=False)
    monkeypatch.delenv("SMTP_PASSWORD", raising=False)
    msg = mailer.build_decision_email("approve", "Kamal Perera", "University transcript", "OP-TR-1", "", "k@example.com")
    assert mailer.send_email(msg) == "skipped"


def test_email_body_is_plain_and_addressed_by_first_name():
    msg = mailer.build_decision_email("reject", "Nimali de Silva", "Police clearance", "", "Blurry photo.", "n@example.com")
    body = msg.get_body(("plain",)).get_content()
    assert body.startswith("Hello Nimali,") and "Blurry photo." in body and "Reference:" not in body
