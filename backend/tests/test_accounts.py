from tests.test_flow import c, H
from app import auth

GOOD = {"full_name": "Nimali Perera", "email": "Nimali.P@Example.com", "phone": "0771234567", "nic": "950720123V", "password": "Kandy2024Tea", "accept_terms": True}


def signup(**kw):
    return c.post("/api/auth/signup", json={**GOOD, **kw})


def errs(r): return r.json()["detail"]["errors"]


def test_signup_login_me_roundtrip():
    email = "rt1@example.com"
    r = signup(email=email)
    assert r.status_code == 200
    u = r.json()["user"]
    assert u["email"] == email and u["phone"] == "+94771234567" and "password" not in str(r.json())
    me = c.get("/api/auth/me", headers={"Authorization": "Bearer " + r.json()["token"]})
    assert me.status_code == 200 and me.json()["user"]["full_name"] == "Nimali Perera"
    ok = c.post("/api/auth/login", json={"email": email.upper(), "password": GOOD["password"]})
    assert ok.status_code == 200 and ok.json()["token"]


def test_each_field_is_validated():
    bad = signup(full_name="1", email="nope", phone="12345", nic="123", password="abc", accept_terms=False)
    assert bad.status_code == 422
    e = errs(bad)
    assert set(e) == {"full_name", "email", "phone", "nic", "password", "accept_terms"}
    assert e["password"] == "password_short"


def test_password_rules():
    assert errs(signup(email="a1@example.com", password="alllowercase1"))["password"] == "password_weak"
    assert errs(signup(email="a2@example.com", password="Password123"))["password"] == "password_common"
    assert errs(signup(email="nimalip@example.com", password="Xnimalip9Z"))["password"] == "password_has_email"


def test_phone_formats_and_optional_nic():
    for p in ("+94 77 123 4567", "94771234567", "077-123-4567"):
        assert auth.clean_phone(p) == ("+94771234567", None)
    assert auth.clean_phone("0111234567")[1] == "phone_invalid"
    assert signup(email="nonic@example.com", nic="").status_code == 200


def test_duplicate_email_rejected_and_never_stores_plain_password():
    assert signup(email="dup@example.com").status_code == 200
    assert errs(signup(email="DUP@example.com"))["email"] == "email_taken"
    from app import db
    assert GOOD["password"] not in str(db.store().select("accounts", {"email": "dup@example.com"}))


def test_wrong_credentials_are_generic_and_lock_after_five():
    signup(email="lock@example.com")
    auth._fail.clear()
    for _ in range(5):
        r = c.post("/api/auth/login", json={"email": "lock@example.com", "password": "Wrong1234"})
        assert r.status_code == 401 and errs(r) == {"form": "credentials"}
    assert c.post("/api/auth/login", json={"email": "lock@example.com", "password": GOOD["password"]}).status_code == 429
    assert c.post("/api/auth/login", json={"email": "ghost@example.com", "password": "Wrong1234"}).status_code == 401
    auth._fail.clear()


def test_tokens_are_signed_and_expire():
    uid = "abc"
    tok = auth.make_token(uid)
    assert auth.read_token(tok) == uid
    assert auth.read_token(tok[:-2] + "xx") is None
    assert auth.read_token(auth.make_token(uid, ttl=-5)) is None
    assert c.get("/api/auth/me").status_code == 401


def test_case_made_while_signed_in_shows_applicant_to_officer(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "test-admin-token")
    tok = signup(email="link@example.com").json()["token"]
    cid = c.post("/api/cases", json={"phone": "web", "language": "en"}, headers={"Authorization": "Bearer " + tok}).json()["case_id"]
    d = c.get(f"/api/admin/requests/{cid}", headers=H).json()
    assert d["applicant"]["email"] == "link@example.com"
