import re
from tests.test_flow import c
from app import auth, mailer, db

OLD = "Kandy2024Tea"
NEW = "Galle2025Rain"


_SENT = []

def _capture(monkeypatch):
    """One shared list, so a later capture call does not hide earlier sends from the test."""
    _SENT.clear()
    monkeypatch.setattr(mailer, "send_email", lambda msg: (_SENT.append(msg), "sent")[1])
    return _SENT


def _signup(email, monkeypatch):
    _capture(monkeypatch)
    r = c.post("/api/auth/signup", json={"full_name": "Reset Tester", "email": email, "phone": "0771234567",
                                        "nic": "", "password": OLD, "accept_terms": True})
    assert r.status_code == 200, r.text
    return r.json()["token"]


def _token_from(msg):
    return re.search(r"token=([A-Za-z0-9_\-\.]+)", msg.get_body(("plain",)).get_content()).group(1)


def test_signup_sends_a_welcome_email(monkeypatch):
    sent = _capture(monkeypatch)
    c.post("/api/auth/signup", json={"full_name": "Welcome Person", "email": "welcome-new@example.com", "phone": "0771234567",
                                    "nic": "", "password": OLD, "accept_terms": True})
    assert any(m["Subject"] == "Welcome to OnePath" and m["To"] == "welcome-new@example.com" for m in sent)


def test_forgot_gives_the_same_answer_for_unknown_and_known_emails(monkeypatch):
    sent = _capture(monkeypatch)
    _signup("known-reset@example.com", monkeypatch)
    sent.clear()
    a = c.post("/api/auth/forgot", json={"email": "nobody-here@example.com"})
    b = c.post("/api/auth/forgot", json={"email": "known-reset@example.com"})
    assert a.status_code == b.status_code == 200 and a.json() == b.json()
    assert sent == [] or all(m["To"] == "known-reset@example.com" for m in sent)


def test_reset_link_sets_a_new_password_and_works_once(monkeypatch):
    sent = _capture(monkeypatch)
    _signup("once-reset@example.com", monkeypatch)
    sent.clear()
    c.post("/api/auth/forgot", json={"email": "once-reset@example.com"})
    msg = sent[-1]
    assert msg["Subject"] == "Reset your OnePath password"
    token = _token_from(msg)
    r = c.post("/api/auth/reset", json={"token": token, "password": NEW})
    assert r.status_code == 200, r.text
    assert c.post("/api/auth/login", json={"email": "once-reset@example.com", "password": NEW}).status_code == 200
    assert c.post("/api/auth/login", json={"email": "once-reset@example.com", "password": OLD}).status_code == 401
    again = c.post("/api/auth/reset", json={"token": token, "password": "Another2025Pw"})
    assert again.status_code == 422          # the link is spent


def test_expired_and_tampered_links_are_rejected(monkeypatch):
    _capture(monkeypatch)
    _signup("expire-reset@example.com", monkeypatch)
    acct = auth.account_by_email("expire-reset@example.com")
    expired = auth.make_reset_token(acct, ttl=-5)
    assert c.post("/api/auth/reset", json={"token": expired, "password": NEW}).status_code == 422
    good = auth.make_reset_token(acct)
    assert c.post("/api/auth/reset", json={"token": good[:-3] + "xyz", "password": NEW}).status_code == 422


def test_reset_password_must_meet_the_password_rules(monkeypatch):
    _capture(monkeypatch)
    _signup("rules-reset@example.com", monkeypatch)
    token = auth.make_reset_token(auth.account_by_email("rules-reset@example.com"))
    r = c.post("/api/auth/reset", json={"token": token, "password": "weakpassword"})
    assert r.status_code == 422 and r.json()["detail"]["errors"]["password"] == "password_weak"


def test_reset_and_session_tokens_cannot_be_swapped(monkeypatch):
    _capture(monkeypatch)
    session = _signup("swap-reset@example.com", monkeypatch)
    acct = auth.account_by_email("swap-reset@example.com")
    reset_tok = auth.make_reset_token(acct)
    # a reset link is not a sign-in
    assert c.get("/api/auth/me", headers={"Authorization": "Bearer " + reset_tok}).status_code == 401
    # a sign-in token is not a reset link
    assert c.post("/api/auth/reset", json={"token": session, "password": NEW}).status_code == 422


def test_reset_emails_are_rate_limited(monkeypatch):
    sent = _capture(monkeypatch)
    _signup("limit-reset@example.com", monkeypatch)
    sent.clear()
    auth._reset_sent.pop("limit-reset@example.com", None)
    c.post("/api/auth/forgot", json={"email": "limit-reset@example.com"})
    c.post("/api/auth/forgot", json={"email": "limit-reset@example.com"})
    assert len([m for m in sent if m["Subject"] == "Reset your OnePath password"]) == 1
