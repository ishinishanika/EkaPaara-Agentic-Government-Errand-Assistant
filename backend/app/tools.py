"""Agent tools (proposal section 8). Every call is scoped to ONE case and audited."""
import base64, io, json
from . import db, knowledge, mock_services

TOOL_SPECS = [
 {"name": "find_process", "description": "Retrieve official requirements for a service from the knowledge base, with source URLs. Answer ONLY from this.",
  "input_schema": {"type": "object", "properties": {"service": {"type": "string", "enum": ["transcript", "police", "nic", "utility"]}}, "required": ["service"]}},
 {"name": "validate_document", "description": "Check an uploaded document is readable, unexpired and the name matches.",
  "input_schema": {"type": "object", "properties": {"doc_type": {"type": "string"}, "filename": {"type": "string"}}, "required": ["doc_type"]}},
 {"name": "fill_form", "description": "Complete the application form from collected user data.",
  "input_schema": {"type": "object", "properties": {"data": {"type": "object"}}, "required": ["data"]}},
 {"name": "request_approval", "description": "Pause and ask the user to approve a high-impact action (submit/pay/send). Required before submit_application.",
  "input_schema": {"type": "object", "properties": {"action": {"type": "string"}}, "required": ["action"]}},
 {"name": "submit_application", "description": "Submit to the (mock) office. Fails unless the user approved.",
  "input_schema": {"type": "object", "properties": {}}},
 {"name": "book_slot", "description": "Book the best available appointment (prefers Saturday).",
  "input_schema": {"type": "object", "properties": {}}},
 {"name": "generate_pass", "description": "Build the One-Trip Pass listing what to bring and when.",
  "input_schema": {"type": "object", "properties": {}}},
 {"name": "track_status", "description": "Return case progress.", "input_schema": {"type": "object", "properties": {}}},
]

def _case(cid):
    c = db.get_case(cid)
    if not c: raise ValueError("unknown case")
    return c

def find_process(cid, service):
    chunks = knowledge.search(service, _case(cid)["language"])
    if not chunks:
        return {"found": False, "message": "No official guidance found; do not guess."}
    db.update_case(cid, service=service)
    db.set_step(cid, "requirements", "done", {"sources": [c["source_url"] for c in chunks]})
    return {"found": True, "required_documents": knowledge.DOCS_REQUIRED[service],
            "passages": [{"text": c["text"], "source": c["source_url"]} for c in chunks]}

def validate_document(cid, doc_type, filename=""):
    fn = filename.lower()
    if "blur" in fn or "dark" in fn:
        res = {"ok": False, "reason": "Image is blurry or dim. Please retake in good light."}
    elif "expired" in fn:
        res = {"ok": False, "reason": "Document appears expired."}
    else:
        res = {"ok": True, "reason": "Readable, not expired, name matches (demo check)."}
    db.add_document(cid, doc_type, res, filename)
    db.set_step(cid, "documents", "done" if res["ok"] else "running", res)
    return res

def fill_form(cid, data):
    db.update_case(cid, data={"form": data})
    db.set_step(cid, "prepare", "done", {"fields": list(data)})
    return {"ok": True, "fields": list(data)}

def request_approval(cid, action):
    db.update_case(cid, status="awaiting_approval", data={"pending_action": action, "approved": False})
    db.set_step(cid, "approve", "needs_approval", {"action": action})
    return {"status": "waiting_for_user", "action": action}

def approve(cid):
    db.update_case(cid, status="approved", data={"approved": True})
    db.audit(cid, "user_approved")
    db.set_step(cid, "approve", "done")

def submit_application(cid):
    c = _case(cid)
    if not c["data"].get("approved"):
        return {"error": "User has not approved. Call request_approval first."}
    res = mock_services.submit_application(cid, c["service"], c["data"].get("form", {}))
    db.update_case(cid, data={"submission": res})
    return res

def book_slot(cid):
    c = _case(cid)
    s = mock_services.best_slot(c["service"])
    db.add_appointment(cid, knowledge.OFFICES[c["service"]], s["date"], s["time"], s["counter"])
    db.set_step(cid, "book", "done", s)
    return {"office": knowledge.OFFICES[c["service"]], **s}

def generate_pass(cid):
    c = _case(cid)
    appt = db.last_appointment(cid)
    if not appt: return {"error": "Book a slot first."}
    bring = knowledge.DOCS_REQUIRED[c["service"]] + ["application_printout"]
    p = {"case_id": cid, "office": appt["office"], "when": appt["datetime"], "counter": appt["counter"],
         "bring": bring, "reference": c["data"].get("submission", {}).get("reference")}
    db.update_case(cid, status="ready", data={"pass": p})
    db.set_step(cid, "ready", "done", p)
    return p

def pass_qr_png(cid):
    import qrcode
    p = _case(cid)["data"].get("pass")
    if not p: return None
    buf = io.BytesIO()
    qrcode.make(json.dumps(p)).save(buf, format="PNG")
    return buf.getvalue()

def track_status(cid):
    c = _case(cid)
    return {"status": c["status"], "service": c["service"], "steps": db.steps(cid)}

REGISTRY = {"find_process": find_process, "validate_document": validate_document, "fill_form": fill_form,
            "request_approval": request_approval, "submit_application": submit_application,
            "book_slot": book_slot, "generate_pass": generate_pass, "track_status": track_status}

def run_tool(cid, name, args):
    db.audit(cid, f"tool:{name}", args)
    try:
        return REGISTRY[name](cid, **args)
    except Exception as e:  # isolate failures per tool call
        return {"error": str(e)}
