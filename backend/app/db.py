"""Storage layer. SQLite for local dev/tests; Supabase (PostgREST + secret key) when
SUPABASE_URL and SUPABASE_SERVICE_KEY are set and DATABASE_PATH is not forced.
All callers use the high-level functions below and always see plain dicts."""
import json, os, sqlite3, threading, uuid
from datetime import datetime, timezone, timedelta

LK = timezone(timedelta(hours=5, minutes=30))  # Sri Lanka time
JSON_COLS = {"data", "result", "validation_result", "detail", "consent"}

def now(): return datetime.now(timezone.utc).isoformat(timespec="microseconds")
def new_id(): return str(uuid.uuid4())

SCHEMA = """
create table if not exists cases (id text primary key, phone text, language text, service text, status text, summary text, data text default '{}', created_at text);
create table if not exists steps (id text primary key, case_id text, name text, status text, result text, created_at text);
create table if not exists documents (id text primary key, case_id text, type text, validation_result text, storage_ref text, created_at text);
create table if not exists appointments (id text primary key, case_id text, office text, datetime text, counter text, created_at text);
create table if not exists messages (id text primary key, case_id text, role text, content text, created_at text);
create table if not exists case_chat (id text primary key, case_id text, sender text, kind text, doc text, body text, created_at text);
create table if not exists accounts (id text primary key, email text unique, full_name text, phone text, nic text, password_hash text, language text, created_at text, last_login text);
create table if not exists audit_log (id text primary key, case_id text, action text, detail text, ts text);
"""

class SqliteStore:
    name = "sqlite"
    def __init__(self, path):
        self.c = sqlite3.connect(path, check_same_thread=False)
        self.c.row_factory = sqlite3.Row
        self.c.executescript(SCHEMA)
        self.lock = threading.Lock()
    @staticmethod
    def _enc(row): return {k: json.dumps(v, ensure_ascii=False) if k in JSON_COLS and v is not None else v for k, v in row.items()}
    @staticmethod
    def _dec(row):
        d = dict(row)
        for k in JSON_COLS & d.keys():
            if isinstance(d[k], str):
                try: d[k] = json.loads(d[k])
                except ValueError: pass
        return d
    def insert(self, table, row):
        if table == "audit_log": row = {k: v for k, v in row.items() if k != "id"}  # integer id, set by the database
        row = self._enc(row)
        with self.lock:
            self.c.execute(f"insert into {table}({','.join(row)}) values({','.join('?'*len(row))})", tuple(row.values()))
            self.c.commit()
    def select(self, table, where=None, in_=None, order=None):
        sql, args = f"select * from {table} where 1=1", []
        for k, v in (where or {}).items(): sql += f" and {k}=?"; args.append(v)
        for k, vs in (in_ or {}).items(): sql += f" and {k} in ({','.join('?'*len(vs))})"; args += list(vs)
        if order: sql += f" order by {order}"
        with self.lock: rows = self.c.execute(sql, args).fetchall()
        return [self._dec(r) for r in rows]
    def update(self, table, where, fields):
        fields = self._enc(fields)
        sets = ",".join(f"{k}=?" for k in fields); cond = " and ".join(f"{k}=?" for k in where)
        with self.lock:
            self.c.execute(f"update {table} set {sets} where {cond}", (*fields.values(), *where.values())); self.c.commit()

class SupabaseStore:
    name = "supabase"
    def __init__(self, url, key):
        import httpx
        self.http = httpx.Client(base_url=url.rstrip("/") + "/rest/v1", timeout=15,
                                 headers={"apikey": key, "Content-Type": "application/json", "Prefer": "return=minimal"})
    def _check(self, r):
        if r.status_code >= 400: raise RuntimeError(f"supabase {r.status_code}: {r.text[:300]}")
        return r
    def insert(self, table, row):
        if table == "audit_log": row = {k: v for k, v in row.items() if k != "id"}  # bigserial in Postgres
        self._check(self.http.post(f"/{table}", json=row))
    def select(self, table, where=None, in_=None, order=None):
        params = {"select": "*"}
        for k, v in (where or {}).items(): params[k] = f"eq.{v}"
        for k, vs in (in_ or {}).items(): params[k] = f"in.({','.join(vs)})"
        if order: params["order"] = order.replace(" desc", ".desc").replace(" asc", ".asc") if " " in order else f"{order}.asc"
        return self._check(self.http.get(f"/{table}", params=params)).json()
    def update(self, table, where, fields):
        self._check(self.http.patch(f"/{table}", params={k: f"eq.{v}" for k, v in where.items()}, json=fields))

_store = None
def store():
    global _store
    if _store is None:
        url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SERVICE_KEY")
        if url and key and not os.getenv("EKAPAARA_FORCE_SQLITE"):
            _store = SupabaseStore(url, key)
        else:
            _store = SqliteStore(os.getenv("DATABASE_PATH", "ekapaara.db"))
    return _store

def reset(): 
    global _store
    _store = None

# ---- high-level API -------------------------------------------------------
def audit(case_id, action, detail=None):
    store().insert("audit_log", {"id": new_id(), "case_id": case_id, "action": action, "detail": detail or {}, "ts": now()})

def create_case(phone="web", language="en"):
    cid = new_id()
    store().insert("cases", {"id": cid, "phone": phone, "language": language, "status": "open", "data": {}, "created_at": now()})
    audit(cid, "case_created", {"phone": phone, "language": language})
    return cid

def get_case(cid):
    try: rows = store().select("cases", {"id": cid})
    except RuntimeError: return None   # e.g. malformed uuid
    return rows[0] if rows else None

def all_cases(): return store().select("cases", order="created_at")

def cases_with_status(statuses): return store().select("cases", in_={"status": list(statuses)}, order="created_at")

def update_case(cid, **kw):
    data = {**(get_case(cid)["data"] or {}), **kw.pop("data", {})}
    store().update("cases", {"id": cid}, {**kw, "data": data})

def set_step(cid, name, status, result=None):
    ex = store().select("steps", {"case_id": cid, "name": name})
    if ex:
        f = {"status": status}
        if result is not None: f["result"] = result
        store().update("steps", {"id": ex[0]["id"]}, f)
    else:
        store().insert("steps", {"id": new_id(), "case_id": cid, "name": name, "status": status, "result": result, "created_at": now()})

def steps(cid):
    return [{"name": s["name"], "status": s["status"], "result": s["result"]} for s in store().select("steps", {"case_id": cid}, order="created_at")]

def add_document(cid, doc_type, validation, ref=""):
    store().insert("documents", {"id": new_id(), "case_id": cid, "type": doc_type, "validation_result": validation, "storage_ref": ref, "created_at": now()})

def latest_documents(cid):
    """Latest validation per document type (a retake supersedes a failed upload)."""
    return {d["type"]: d["validation_result"] for d in store().select("documents", {"case_id": cid}, order="created_at")}

def add_appointment(cid, office, date_str, time_str, counter):
    store().insert("appointments", {"id": new_id(), "case_id": cid, "office": office,
                   "datetime": f"{date_str}T{time_str}:00+05:30", "counter": counter, "created_at": now()})

def last_appointment(cid):
    rows = store().select("appointments", {"case_id": cid}, order="created_at")
    if not rows: return None
    a = rows[-1]
    a["datetime"] = datetime.fromisoformat(a["datetime"]).astimezone(LK).strftime("%Y-%m-%d %H:%M")
    return a

def add_message(cid, role, content):
    store().insert("messages", {"id": new_id(), "case_id": cid, "role": role, "content": content, "created_at": now()})

def messages(cid): return store().select("messages", {"case_id": cid}, order="created_at")


# ---- officer <-> citizen chat (separate from the Eka assistant conversation in `messages`) ----
CHAT_KINDS = ("chat", "document_issue")

def add_chat(cid, sender, body, kind="chat", doc=None):
    row = {"id": new_id(), "case_id": cid, "sender": sender, "kind": kind, "doc": doc, "body": body, "created_at": now()}
    store().insert("case_chat", row)
    return row

def chat(cid): return store().select("case_chat", {"case_id": cid}, order="created_at")

def chat_state():
    """case_id -> {'last': sender of the newest message, 'total': n}. One query for the whole officer queue."""
    out = {}
    for r in store().select("case_chat", order="created_at"):
        o = out.setdefault(r["case_id"], {"last": None, "total": 0})
        o["last"], o["total"] = r["sender"], o["total"] + 1
    return out
