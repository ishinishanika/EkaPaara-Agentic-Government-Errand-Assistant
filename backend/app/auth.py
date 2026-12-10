"""Citizen accounts: sign up, log in, who-am-I.

- Passwords are hashed with scrypt (standard library, per-user random salt). Plain passwords are never stored or logged.
- Sessions are signed, expiring tokens (HMAC-SHA256 with AUTH_SECRET), sent as `Authorization: Bearer <token>`.
- Every field is validated here in code; the browser repeats the same rules only to give faster feedback.
- Errors are short codes per field, so the interface can show them in Sinhala, Tamil or English.
"""
import base64, hashlib, hmac, json, os, re, secrets, time, unicodedata
from fastapi import APIRouter, BackgroundTasks, Header, HTTPException
from pydantic import BaseModel, Field
from . import db, extract

router = APIRouter(prefix="/api/auth")

TOKEN_TTL = 7 * 24 * 3600
LOCK_AFTER, LOCK_SECONDS = 5, 300
COMMON = {"password", "password1", "password123", "passw0rd", "qwerty123", "qwertyuiop", "letmein123", "welcome123", "admin1234",
          "iloveyou1", "abc12345", "12345678", "123456789", "1234567890", "11111111", "sri lanka", "srilanka123", "colombo123", "ekapaara1"}
_fail = {}            # email -> [count, locked_until]
_FALLBACK_SECRET = secrets.token_hex(32)   # used only if AUTH_SECRET is not set; tokens then die when the server restarts


def _secret():
    return (os.getenv("AUTH_SECRET") or _FALLBACK_SECRET).encode()


# ---------------- validation ----------------
def clean_name(raw):
    name = " ".join((raw or "").split())
    if not 2 <= len(name) <= 60: return None, "name_length"
    if not name[0].isalpha(): return None, "name_chars"
    for ch in name:
        if not (ch.isalpha() or ch in " .'’-" or unicodedata.category(ch).startswith("M")): return None, "name_chars"
    return name, None


EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$")

def clean_email(raw):
    e = (raw or "").strip().lower()
    if not e or len(e) > 254 or not EMAIL_RE.match(e) or ".." in e or e.split("@")[0].startswith(".") or e.split("@")[0].endswith("."):
        return None, "email_invalid"
    return e, None


def clean_phone(raw):
    """Sri Lankan mobile numbers only. 07X XXX XXXX, +94 7X XXX XXXX or 94 7X XXX XXXX, normalised to +947XXXXXXXX."""
    s = re.sub(r"[\s\-()]", "", raw or "")
    m = re.fullmatch(r"(?:\+94|94|0)(7[0124-8]\d{7})", s)
    return (f"+94{m[1]}", None) if m else (None, "phone_invalid")


def clean_nic(raw):
    if not (raw or "").strip(): return None, None            # optional
    p = extract.parse_nic(raw)
    return (p["number"], None) if p else (None, "nic_invalid")


def check_password(pw, email=""):
    pw = pw or ""
    if len(pw) < 8: return "password_short"
    if len(pw) > 128: return "password_long"
    if not (re.search(r"[a-z]", pw) and re.search(r"[A-Z]", pw) and re.search(r"\d", pw)): return "password_weak"
    if pw.lower() in COMMON: return "password_common"
    local = (email or "").split("@")[0]
    if len(local) >= 4 and local.lower() in pw.lower(): return "password_has_email"
    return None


# ---------------- hashing and tokens ----------------
def hash_password(pw, salt=None):
    salt = salt or secrets.token_bytes(16)
    h = hashlib.scrypt(pw.encode(), salt=salt, n=2 ** 14, r=8, p=1, dklen=32)
    return "scrypt$" + base64.b64encode(salt).decode() + "$" + base64.b64encode(h).decode()


def verify_password(pw, stored):
    try:
        _, s, h = stored.split("$")
        salt, want = base64.b64decode(s), base64.b64decode(h)
    except Exception:
        return False
    got = hashlib.scrypt((pw or "").encode(), salt=salt, n=2 ** 14, r=8, p=1, dklen=32)
    return hmac.compare_digest(got, want)

_DUMMY = hash_password("not-a-real-password")      # so a wrong email costs the same time as a wrong password


def _b64(b): return base64.urlsafe_b64encode(b).rstrip(b"=").decode()
def _unb64(s): return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))

def make_token(uid, ttl=TOKEN_TTL):
    body = _b64(json.dumps({"sub": uid, "exp": int(time.time()) + ttl}).encode())
    return body + "." + _b64(hmac.new(_secret(), body.encode(), hashlib.sha256).digest())

def read_token(tok):
    try:
        body, sig = tok.split(".")
        if not hmac.compare_digest(_unb64(sig), hmac.new(_secret(), body.encode(), hashlib.sha256).digest()): return None
        p = json.loads(_unb64(body))
        if p.get("purpose"):          # reset tokens are not session tokens
            return None
        return p["sub"] if p["exp"] > time.time() else None
    except Exception:
        return None


# ---- password reset: a signed link that works once and expires ----
RESET_TTL = 30 * 60
_reset_sent = {}          # email -> last time a reset email was sent (simple cooldown)
RESET_COOLDOWN = 60

def _pw_fingerprint(pwhash):
    return hashlib.sha256(pwhash.encode()).hexdigest()[:20]

def make_reset_token(acct, ttl=RESET_TTL):
    """Signed link token. Includes a fingerprint of the current password hash, so it stops working once the password changes."""
    body = _b64(json.dumps({"sub": acct["id"], "purpose": "reset", "fp": _pw_fingerprint(acct["password_hash"]),
                            "exp": int(time.time()) + ttl}).encode())
    return body + "." + _b64(hmac.new(_secret(), body.encode(), hashlib.sha256).digest())

def read_reset_token(tok):
    """The account a valid, unexpired, unused reset token belongs to, or None."""
    try:
        body, sig = tok.split(".")
        if not hmac.compare_digest(_unb64(sig), hmac.new(_secret(), body.encode(), hashlib.sha256).digest()): return None
        p = json.loads(_unb64(body))
        if p.get("purpose") != "reset" or p["exp"] <= time.time(): return None
        acct = account_by_id(p["sub"])
        if not acct or _pw_fingerprint(acct["password_hash"]) != p["fp"]: return None
        return acct
    except Exception:
        return None


def public(a):
    return {"id": a["id"], "full_name": a["full_name"], "email": a["email"], "phone": a.get("phone") or "", "nic": a.get("nic") or ""}

def account_by_id(uid):
    try: rows = db.store().select("accounts", {"id": uid})
    except RuntimeError: return None
    return rows[0] if rows else None

def account_by_email(email):
    rows = db.store().select("accounts", {"email": email})
    return rows[0] if rows else None

def current(authorization):
    """Account for an `Authorization: Bearer` header, or None. Never raises."""
    if not authorization or not authorization.lower().startswith("bearer "): return None
    uid = read_token(authorization[7:].strip())
    return account_by_id(uid) if uid else None


# ---------------- routes ----------------
class SignUp(BaseModel):
    full_name: str = Field(default="", max_length=200)
    email: str = Field(default="", max_length=300)
    phone: str = Field(default="", max_length=40)
    nic: str = Field(default="", max_length=30)
    password: str = Field(default="", max_length=300)
    accept_terms: bool = False
    language: str = "en"

class Login(BaseModel):
    email: str = Field(default="", max_length=300)
    password: str = Field(default="", max_length=300)

class Forgot(BaseModel):
    email: str = Field(default="", max_length=300)

class Reset(BaseModel):
    token: str = Field(default="", max_length=800)
    password: str = Field(default="", max_length=300)


def _errors(errs):
    raise HTTPException(422, {"errors": errs})


def _send_account_email(kind, acct_id, link=""):
    from . import mailer
    acct = account_by_id(acct_id)
    if not acct or not acct.get("email"):
        return
    msg = mailer.build_account_email(kind, acct.get("full_name", ""), acct["email"], link)
    result = mailer.send_email(msg)
    db.audit(None, "email_" + kind + "_" + result, {"account": acct_id})

@router.post("/signup")
def signup(b: SignUp, background: BackgroundTasks):
    errs = {}
    name, e = clean_name(b.full_name)
    if e: errs["full_name"] = e
    email, e = clean_email(b.email)
    if e: errs["email"] = e
    phone, e = clean_phone(b.phone)
    if e: errs["phone"] = e
    nic, e = clean_nic(b.nic)
    if e: errs["nic"] = e
    e = check_password(b.password, email or "")
    if e: errs["password"] = e
    if not b.accept_terms: errs["accept_terms"] = "terms_required"
    if email and "email" not in errs and account_by_email(email): errs["email"] = "email_taken"
    if errs: _errors(errs)
    row = {"id": db.new_id(), "email": email, "full_name": name, "phone": phone, "nic": nic or None, "password_hash": hash_password(b.password),
           "language": b.language if b.language in ("en", "si", "ta") else "en", "created_at": db.now()}
    db.store().insert("accounts", row)
    db.audit(None, "account_created", {"account": row["id"]})
    background.add_task(_send_account_email, "welcome", row["id"])
    return {"token": make_token(row["id"]), "user": public(row)}


@router.post("/login")
def login(b: Login):
    email, _ = clean_email(b.email)
    key = email or "?"
    st = _fail.get(key, [0, 0])
    if st[1] > time.time():
        raise HTTPException(429, {"errors": {"form": "locked"}, "retry_after": int(st[1] - time.time())})
    acct = account_by_email(email) if email else None
    ok = verify_password(b.password, acct["password_hash"] if acct else _DUMMY)
    if not (acct and ok):
        n = st[0] + 1
        _fail[key] = [0, time.time() + LOCK_SECONDS] if n >= LOCK_AFTER else [n, 0]
        raise HTTPException(401, {"errors": {"form": "credentials"}})
    _fail.pop(key, None)
    db.store().update("accounts", {"id": acct["id"]}, {"last_login": db.now()})
    return {"token": make_token(acct["id"]), "user": public(acct)}


@router.post("/forgot")
def forgot(b: Forgot, background: BackgroundTasks):
    """Always gives the same answer, so people cannot find out which emails have accounts."""
    import os, time as _t
    msg = {"ok": True, "message": "If an account exists for that email, a reset link has been sent. Check your inbox and spam folder."}
    email, _ = clean_email(b.email)
    if not email: return msg
    if _t.time() - _reset_sent.get(email, 0) < RESET_COOLDOWN: return msg
    acct = account_by_email(email)
    if acct:
        _reset_sent[email] = _t.time()
        link = os.getenv("APP_URL", "http://localhost:5173").rstrip("/") + "/reset.html?token=" + make_reset_token(acct)
        background.add_task(_send_account_email, "password_reset", acct["id"], link)
    return msg


@router.post("/reset")
def reset(b: Reset):
    acct = read_reset_token(b.token.strip())
    if not acct:
        raise HTTPException(422, {"errors": {"token": "reset_invalid"}})
    e = check_password(b.password, acct["email"])
    if e: _errors({"password": e})
    db.store().update("accounts", {"id": acct["id"]}, {"password_hash": hash_password(b.password)})
    _fail.pop(acct["email"], None)
    db.audit(None, "password_reset", {"account": acct["id"]})
    return {"ok": True}


@router.get("/me")
def me(authorization: str = Header(default="")):
    a = current(authorization)
    if not a: raise HTTPException(401, "not signed in")
    return {"user": public(a)}
