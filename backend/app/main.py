import asyncio, hmac, json, os
from typing import Literal
from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, Header, HTTPException, Query, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from . import agent, auth, db, engine, knowledge, mailer, mock_services, offices, smart_routes, speech, tools

app = FastAPI(title="OnePath API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")],
                   allow_methods=["*"], allow_headers=["*"])

app.include_router(smart_routes.router)
app.include_router(auth.router)

class NewCase(BaseModel):
    language: str = "en"
    phone: str = "web"

class ChatIn(BaseModel):
    text: str = ""
    files: list[str] = []
    language: str = ""

def _need(cid):
    c = db.get_case(cid)
    if not c: raise HTTPException(404, "case not found")
    return c

@app.get("/api/health")
def health(): return {"ok": True}

@app.post("/api/cases")
def new_case(b: NewCase, authorization: str = Header(default="")):
    cid = db.create_case(b.phone, b.language)
    acct = auth.current(authorization)          # signed-in citizens: link the request to their account
    if acct: db.update_case(cid, data={"account_id": acct["id"]})
    return {"case_id": cid}

@app.get("/api/cases/{cid}")
def get_case(cid: str):
    c = _need(cid)
    svc = c.get("service")
    pending = engine._pending_docs(cid, svc) if svc in knowledge.DOCS_REQUIRED else []
    return {
        **c,
        "steps": db.steps(cid),
        "pending_docs": pending,
        "latest_documents": db.latest_documents(cid),
        "proposed_slot": mock_services.best_slot(svc) if svc in knowledge.DOCS_REQUIRED else None,
    }

@app.post("/api/cases/{cid}/chat")
def chat(cid: str, b: ChatIn):
    c = _need(cid)
    if b.language in ("en", "si", "ta") and b.language != c.get("language"):
        db.update_case(cid, language=b.language)
    return {"reply": agent.handle(cid, b.text, b.files), "case": get_case(cid)}

@app.post("/api/cases/{cid}/voice")
async def voice_note(
    cid: str,
    file: UploadFile = File(...),
    language: str = Form(default=""),
    transcript_hint: str = Form(default=""),
):
    c = _need(cid)
    audio_bytes = await file.read()
    lang_hint = language or c.get("language") or "en"
    try:
        res = speech.transcribe(
            audio_bytes,
            mime_type=file.content_type or "audio/ogg",
            language=lang_hint,
            hint=transcript_hint,
        )
    except speech.SpeechError as e:
        msg = str(e)
        status_code = 503 if "not configured" in msg.lower() else 422
        raise HTTPException(status_code, msg)

    if res["language"] in ("si", "ta", "en") and res["language"] != c.get("language"):
        db.update_case(cid, language=res["language"])
    db.audit(cid, "voice_note", {"provider": res["provider"], "language": res["language"], "bytes": len(audio_bytes)})
    reply = agent.handle(cid, res["transcript"], [])
    return {
        "transcript": res["transcript"],
        "language": res["language"],
        "provider": res["provider"],
        "reply": reply,
        "case": get_case(cid),
    }

class DocIn(BaseModel):
    doc_type: str = "document"
    filename: str = ""
    image_b64: str = Field(default="", max_length=9_000_000)
    mime: str = ""

class PrepareIn(BaseModel):
    service: str
    form: dict = {}

@app.post("/api/cases/{cid}/process")
def process(cid: str, b: PrepareIn):
    _need(cid)
    return tools.run_tool(cid, "find_process", {"service": b.service})

@app.post("/api/cases/{cid}/documents")
def documents(cid: str, b: DocIn):
    c = _need(cid)
    svc = c.get("service")
    doc_type = b.doc_type
    if doc_type in ("auto", "document", "") and svc in knowledge.DOCS_REQUIRED:
        pending = engine._pending_docs(cid, svc)
        if pending:
            doc_type = pending[0]
    res = tools.run_tool(cid, "validate_document", {
        "doc_type": doc_type,
        "filename": b.filename,
        "image_b64": b.image_b64,
        "mime": b.mime,
    })
    case_out = get_case(cid)
    return {**res, "doc_type": doc_type, "pending_docs": case_out["pending_docs"], "case": case_out}

@app.post("/api/cases/{cid}/prepare")
def prepare(cid: str, b: PrepareIn):
    """Fill the form, propose a slot and pause for the user's approval."""
    _need(cid)
    tools.run_tool(cid, "find_process", {"service": b.service})
    tools.run_tool(cid, "fill_form", {"data": b.form})
    tools.run_tool(cid, "request_approval", {"action": f"Submit {b.service} application"})
    return {"proposed_slot": mock_services.best_slot(b.service), "status": "awaiting_approval"}

@app.post("/api/cases/{cid}/approve")
def approve(cid: str):
    """Explicit user click: approve -> submit -> book -> pass (deterministic, no LLM)."""
    if _need(cid)["status"] != "awaiting_approval": raise HTTPException(409, "nothing awaiting approval")
    return engine.finalize(cid)

@app.get("/api/cases/{cid}/events")
async def events(cid: str):
    """Server-Sent Events feed for the live 'agent at work' timeline."""
    _need(cid)
    async def gen():
        last = None
        for _ in range(600):
            snap = json.dumps(get_case(cid), ensure_ascii=False, default=str)
            if snap != last:
                yield f"data: {snap}\n\n"; last = snap
            await asyncio.sleep(1)
    return StreamingResponse(gen(), media_type="text/event-stream")

@app.get("/api/cases/{cid}/pass.png")
def pass_png(cid: str):
    png = tools.pass_qr_png(cid)
    if not png: raise HTTPException(404, "pass not issued yet")
    return Response(png, media_type="image/png")

@app.get("/api/cases/{cid}/pass.pdf")
def pass_pdf(cid: str):
    pdf = tools.pass_pdf(cid)
    if not pdf: raise HTTPException(404, "pass not issued yet")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="OnePath-Pass-{cid[:8]}.pdf"'})

@app.get("/api/cases/{cid}/form.pdf")
def form_pdf(cid: str):
    pdf = tools.form_pdf(cid)
    if not pdf: raise HTTPException(404, "application form not prepared yet")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="OnePath-Form-{cid[:8]}.pdf"'})

@app.get("/api/mock/slots/{service}")
def slots(service: str): return mock_services.slots(service)

@app.get("/api/officer/applications")
def officer_applications():
    out = []
    for c in db.cases_with_status(("approved", "ready")):
        latest = db.latest_documents(c["id"])
        ok = bool(latest) and all(v.get("ok") for v in latest.values())
        data = c["data"] or {}
        out.append({"case_id": c["id"], "service": c["service"], "reference": data.get("submission", {}).get("reference"),
                    "complete": ok, "confidence": 0.95 if ok else 0.5, "flags": [] if ok else ["document check failed"],
                    "appointment": data.get("pass", {}).get("when")})
    return out


# ---- admin console: officers review submitted requests and reply ---------------------------------
# Protected by ADMIN_TOKEN (server-side secret, sent as the X-Admin-Token header).
def admin_only(x_admin_token: str = Header(default="")):
    token = os.getenv("ADMIN_TOKEN", "")
    if not token:
        raise HTTPException(503, "admin console is disabled: set ADMIN_TOKEN in backend/.env")
    if not hmac.compare_digest(x_admin_token.encode(), token.encode()):
        raise HTTPException(401, "invalid admin token")

class Respond(BaseModel):
    action: Literal["approve", "reject", "request_info"]
    note: str = Field(default="", max_length=1000)

REVIEW_STATUS = {"approve": "approved", "reject": "rejected", "request_info": "info_requested"}

def _review(c):
    return (c.get("data") or {}).get("review") or {"status": "pending", "note": "", "at": None, "history": []}

def _review_status(c):
    st = _review(c)["status"]
    submitted = bool((c.get("data") or {}).get("submission"))
    return "draft" if st == "pending" and not submitted else st

def _summary(c, chat=None):
    data = c.get("data") or {}
    docs = db.latest_documents(c["id"])
    return {"case_id": c["id"], "service": c.get("service"), "case_status": c.get("status"), "language": c.get("language"),
            "created_at": c.get("created_at"), "reference": data.get("submission", {}).get("reference"),
            "submitted": bool(data.get("submission")), "documents": len(docs),
            "documents_ok": bool(docs) and all(v.get("ok") for v in docs.values()),
            "review": _review_status(c), "when": data.get("pass", {}).get("when"),
            "chat_total": (chat or {}).get("total", 0), "awaiting_officer": (chat or {}).get("last") == "citizen"}

@app.get("/api/admin/requests", dependencies=[Depends(admin_only)])
def admin_list():
    state = db.chat_state()
    rows = [_summary(c, state.get(c["id"])) for c in db.all_cases()]
    rows.sort(key=lambda r: r["created_at"] or "", reverse=True)
    counts = {k: sum(1 for r in rows if r["review"] == k) for k in ("draft", "pending", "info_requested", "approved", "rejected")}
    return {"requests": rows, "counts": counts, "total": len(rows)}

def _applicant(c):
    aid = (c.get("data") or {}).get("account_id")
    a = auth.account_by_id(aid) if aid else None
    return {"name": a["full_name"], "phone": a.get("phone") or "", "email": a["email"]} if a else None

@app.get("/api/admin/requests/{cid}", dependencies=[Depends(admin_only)])
def admin_detail(cid: str):
    c = _need(cid)
    data = c.get("data") or {}
    return {**_summary(c), "steps": db.steps(cid), "documents_detail": db.latest_documents(cid),
            "messages": [{"role": m["role"], "content": m["content"], "at": m["created_at"]} for m in db.messages(cid)],
            "appointment": db.last_appointment(cid), "form": data.get("form") or data.get("wf", {}).get("slots", {}),
            "review_detail": _review(c), "applicant": _applicant(c)}

class SendDoc(BaseModel):
    document: Literal["pass", "form"]

@app.post("/api/admin/requests/{cid}/send-document", dependencies=[Depends(admin_only)])
def admin_send_document(cid: str, b: SendDoc):
    """Email the approved request's One-Trip Pass or application summary (PDF) to the signed-in citizen."""
    c = _need(cid)
    if _review(c)["status"] != "approved":
        raise HTTPException(409, "approve the request before sending its documents")
    applicant = _applicant(c)
    if not applicant or not applicant.get("email"):
        raise HTTPException(409, "this request has no account email, so it cannot be emailed")
    pdf = tools.pass_pdf(cid) if b.document == "pass" else tools.form_pdf(cid)
    if not pdf:
        raise HTTPException(404, "that document is not ready yet")
    service = offices.SERVICE_NAMES.get(c.get("service") or "", c.get("service") or "your request")
    reference = (c.get("data") or {}).get("submission", {}).get("reference", "")
    msg = mailer.build_document_email(b.document, applicant.get("name", ""), service, reference, pdf, applicant["email"])
    result = mailer.send_email(msg)
    db.audit(cid, "document_emailed", {"document": b.document, "result": result})
    if result != "sent":
        raise HTTPException(503, f"the email was not sent ({result}). Check the email settings in backend/.env.")
    return {"ok": True, "document": b.document, "to": applicant["email"]}

@app.post("/api/admin/requests/{cid}/respond", dependencies=[Depends(admin_only)])
def admin_respond(cid: str, b: Respond, background: BackgroundTasks):
    c = _need(cid)
    note = b.note.strip()
    if b.action in ("reject", "request_info") and not note:
        raise HTTPException(422, "a note is required so the citizen knows what to do next")
    if b.action in ("approve", "reject") and not (c.get("data") or {}).get("submission"):
        raise HTTPException(409, "this request has not been submitted by the citizen yet")
    rv = _review(c)
    entry = {"action": b.action, "note": note, "at": db.now()}
    new = {"status": REVIEW_STATUS[b.action], "note": note, "at": entry["at"], "history": [*rv.get("history", []), entry]}
    db.update_case(cid, data={"review": new})
    db.audit(cid, "officer_response", {"action": b.action, "has_note": bool(note)})
    # Tell the citizen in their Officer messages tab, so the decision arrives as a message, not only as a status.
    db.add_chat(cid, "officer", _decision_message(b.action, note))
    db.audit(cid, "officer_message_sent", {"action": b.action})
    background.add_task(_email_citizen, cid, b.action, note)
    return {"ok": True, "review": new}

DECISION_TEXT = {
    "approve": "Good news: an officer has approved your request.",
    "reject": "An officer could not approve your request.",
    "request_info": "An officer needs a little more information from you.",
}

def _email_citizen(cid, action, note):
    """Email the signed-in applicant about the decision. Guests have no email on record, so nothing is sent."""
    c = db.get_case(cid)
    if not c:
        return
    applicant = _applicant(c)
    if not applicant or not applicant.get("email"):
        db.audit(cid, "email_skipped", {"reason": "no account email", "action": action})
        return
    service = offices.SERVICE_NAMES.get(c.get("service") or "", c.get("service") or "Your request")
    reference = (c.get("data") or {}).get("submission", {}).get("reference", "")
    msg = mailer.build_decision_email(action, applicant.get("name", ""), service, reference, note, applicant["email"])
    result = mailer.send_email(msg)
    db.audit(cid, "email_" + result, {"action": action})

def _decision_message(action, note):
    text = DECISION_TEXT[action]
    return f"{text}\n\n{note}" if note else text

# ---- officer <-> citizen chat: quick, direct messages about a request (e.g. a problem with a document) ----
class ChatMsg(BaseModel):
    body: str = Field(min_length=1, max_length=1000)

class OfficerMsg(BaseModel):
    body: str = Field(min_length=1, max_length=1000)
    kind: Literal["chat", "document_issue"] = "chat"
    doc: str = Field(default="", max_length=60)

MAX_CITIZEN_MSGS = 100

def _thread(cid):
    return [{"id": m["id"], "sender": m["sender"], "kind": m["kind"], "doc": m.get("doc") or "", "body": m["body"], "at": m["created_at"]} for m in db.chat(cid)]

@app.get("/api/cases/{cid}/thread")
def citizen_thread(cid: str):
    _need(cid)
    return {"messages": _thread(cid)}

@app.post("/api/cases/{cid}/thread")
def citizen_say(cid: str, b: ChatMsg):
    _need(cid)
    body = b.body.strip()
    if not body: raise HTTPException(422, "message is empty")
    if sum(1 for m in db.chat(cid) if m["sender"] == "citizen") >= MAX_CITIZEN_MSGS:
        raise HTTPException(429, "message limit reached for this request")
    db.add_chat(cid, "citizen", body)
    db.audit(cid, "citizen_chat", {"chars": len(body)})
    return {"messages": _thread(cid)}

@app.get("/api/admin/requests/{cid}/thread", dependencies=[Depends(admin_only)])
def admin_thread(cid: str):
    _need(cid)
    return {"messages": _thread(cid)}

@app.post("/api/admin/requests/{cid}/thread", dependencies=[Depends(admin_only)])
def admin_say(cid: str, b: OfficerMsg):
    _need(cid)
    body = b.body.strip()
    if not body: raise HTTPException(422, "message is empty")
    doc = b.doc.strip() if b.kind == "document_issue" else ""
    if b.kind == "document_issue" and not doc: raise HTTPException(422, "say which document has the problem")
    db.add_chat(cid, "officer", body, b.kind, doc or None)
    db.audit(cid, "officer_chat", {"kind": b.kind, "doc": doc})
    return {"messages": _thread(cid)}

@app.get("/api/cases/{cid}/updates")
def case_updates(cid: str):
    """What the citizen sees: the officer's latest decision and note (no internal data)."""
    return _review(_need(cid))

def _find_or_create_phone_case(phone: str, language: str = "en") -> str:
    existing = db.store().select("cases", {"phone": phone}, order="created_at desc")
    for c in existing:
        if c.get("status") != "closed":
            return c["id"]
    return db.create_case(phone, language)


def _download_whatsapp_media(media_id: str):
    import httpx

    token = os.getenv("WHATSAPP_TOKEN", "")
    if not token or not media_id:
        return None, None
    headers = {"Authorization": f"Bearer {token}"}
    meta = httpx.get(f"https://graph.facebook.com/v21.0/{media_id}", headers=headers, timeout=15.0)
    meta.raise_for_status()
    info = meta.json()
    media_url = info.get("url")
    if not media_url:
        return None, None
    bin_resp = httpx.get(media_url, headers=headers, timeout=25.0)
    bin_resp.raise_for_status()
    return bin_resp.content, info.get("mime_type") or "audio/ogg"


def _send_whatsapp_text(to_phone: str, text: str):
    import httpx

    token = os.getenv("WHATSAPP_TOKEN", "")
    phone_id = os.getenv("WHATSAPP_PHONE_NUMBER_ID", "")
    if not token or not phone_id or not to_phone or not text:
        return False
    httpx.post(
        f"https://graph.facebook.com/v21.0/{phone_id}/messages",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        json={
            "messaging_product": "whatsapp",
            "to": to_phone,
            "type": "text",
            "text": {"body": text[:4096]},
        },
        timeout=15.0,
    ).raise_for_status()
    return True


@app.get("/api/whatsapp/webhook")
def wa_verify(
    hub_mode: str = Query(default="", alias="hub.mode"),
    hub_verify_token: str = Query(default="", alias="hub.verify_token"),
    hub_challenge: str = Query(default="", alias="hub.challenge"),
):
    expected = os.getenv("WHATSAPP_VERIFY_TOKEN", "")
    if hub_mode == "subscribe" and expected and hmac.compare_digest(hub_verify_token, expected):
        return Response(content=hub_challenge, media_type="text/plain")
    raise HTTPException(403, "invalid WhatsApp verify token")


@app.post("/api/whatsapp/webhook")
def wa_inbound(payload: dict):
    processed = []
    for entry in payload.get("entry") or []:
        for change in entry.get("changes") or []:
            value = change.get("value") or {}
            for msg in value.get("messages") or []:
                phone = str(msg.get("from") or "").strip()
                if not phone:
                    continue
                cid = _find_or_create_phone_case(phone)
                mtype = msg.get("type")
                if mtype == "text":
                    text = ((msg.get("text") or {}).get("body") or "").strip()
                    if text:
                        reply = agent.handle(cid, text, [])
                        _send_whatsapp_text(phone, reply)
                        processed.append({"case_id": cid, "type": "text", "reply": reply})
                elif mtype == "audio":
                    audio_obj = msg.get("audio") or {}
                    media_id = audio_obj.get("id", "")
                    hint = audio_obj.get("transcript_hint", "")
                    try:
                        if hint and speech.provider() == "mock":
                            audio_bytes, mime = b"mock-audio", audio_obj.get("mime_type") or "audio/ogg"
                        else:
                            audio_bytes, mime = _download_whatsapp_media(media_id)
                        if not audio_bytes:
                            raise speech.SpeechError("Unable to download WhatsApp voice note media.")
                        res = speech.transcribe(audio_bytes, mime_type=mime, hint=hint)
                        if res["language"] in ("si", "ta", "en"):
                            db.update_case(cid, language=res["language"])
                        db.audit(cid, "whatsapp_voice_note", {"media_id": media_id, "language": res["language"]})
                        reply = agent.handle(cid, res["transcript"], [])
                        _send_whatsapp_text(phone, reply)
                        processed.append({
                            "case_id": cid,
                            "type": "audio",
                            "transcript": res["transcript"],
                            "language": res["language"],
                            "reply": reply,
                        })
                    except Exception as exc:
                        err_reply = "Sorry, I could not hear that voice note clearly. Please try again or type your message."
                        _send_whatsapp_text(phone, err_reply)
                        processed.append({"case_id": cid, "type": "audio", "error": str(exc)})
    return {"received": True, "processed": processed}
