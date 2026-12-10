"""Deterministic errand engine (the 'agent' core).

Per case it moves through: pick service -> collect slots -> show official requirements ->
validate documents -> ask approval -> submit + book + issue pass. Every transition is code;
the language layer only extracts values. Approval is accepted ONLY from the user's own
YES/NO text or the approve button endpoint, never from model output."""
import re
from . import db, knowledge, language, mock_services, qa, tools, workflows

NL = chr(10)
_PUNCT = re.compile(r"[^\w඀-෿஀-௿ ]")


def _norm(text): return _PUNCT.sub("", (text or "").lower()).strip()


def _wf(case): return case["data"].get("wf") or {"slots": {}, "requirements_shown": False}


def _missing_slot(service, slots):
    return next((s for s in workflows.WORKFLOWS[service]["slots"] if s["name"] not in slots), None)


def handle(case_id, text, files=None):
    files = files or []
    case = db.get_case(case_id)
    lang = case["language"] or "en"

    if case["status"] == "ready":
        return workflows.msg("closed", lang)
    if case["status"] == "awaiting_approval":
        return _approval_turn(case_id, text, lang)

    wf = _wf(case)
    service = case["service"]
    pending = None
    if service and (slot := _missing_slot(service, wf["slots"])):
        pending = slot["name"]

    interp = language.interpret(text, service, pending)
    db.audit(case_id, "interpreted", {"source": interp["source"], "service": interp["service"],
                                      "slots": list(interp["slots"]), "question": interp["is_question"]})

    if not service and interp["service"]:
        service = interp["service"]
        db.update_case(case_id, service=service)
    elif (service and interp["service"] and interp["service"] != service
          and not interp["is_question"] and pending not in interp["slots"]):
        service = interp["service"]               # user clearly asked for a different errand: restart it cleanly
        wf = {"slots": {}, "requirements_shown": False}
        db.update_case(case_id, service=service, data={"wf": wf})

    topic = interp["service"] or service            # a question is answered about the service it names
    prefix = _answer_question(case_id, text, topic, lang) if interp["is_question"] else None
    flow = _advance(case_id, service, wf, interp, files, lang)
    return prefix + NL + NL + flow if prefix else flow


def _answer_question(case_id, text, service, lang):
    """Unexpected question: answer from official passages only (qa has no access to the case)."""
    answer, sources = qa.answer(text, service, lang)
    db.audit(case_id, "qa", {"answered": bool(answer), "sources": sources})
    if not answer:
        return workflows.msg("qa_none", lang)
    return workflows.msg("qa_answer", lang, text=answer, source=", ".join(sources))


def _advance(case_id, service, wf, interp, files, lang):
    if not service:
        return workflows.msg("ask_service", lang)
    wf["slots"].update(interp["slots"])
    db.update_case(case_id, data={"wf": wf})
    db.set_step(case_id, "understand", "done" if not _missing_slot(service, wf["slots"]) else "running")

    if slot := _missing_slot(service, wf["slots"]):
        return workflows._t(slot["ask"], lang)

    reply = []
    if not wf["requirements_shown"]:
        info = tools.run_tool(case_id, "find_process", {"service": service})
        if not info.get("found"):
            return workflows.msg("no_guidance", lang)
        top = info["passages"][0]
        wf["requirements_shown"] = True
        db.update_case(case_id, data={"wf": wf})
        reply.append(workflows.msg("requirements", lang, text=top["text"], source=top["source"],
                                   docs=_docs_label(info["required_documents"])))
        if not files:
            return NL.join(reply)

    return NL.join(reply + [_documents_turn(case_id, service, wf, files, lang)])


def _docs_label(docs): return ", ".join(d.replace("_", " ") for d in docs)


def _pending_docs(case_id, service):
    good = {t for t, v in db.latest_documents(case_id).items() if v.get("ok")}
    return [d for d in knowledge.DOCS_REQUIRED[service] if d not in good]


def _documents_turn(case_id, service, wf, files, lang):
    pending = _pending_docs(case_id, service)
    for f in files:
        if not pending: break
        doc = pending[0]
        res = tools.run_tool(case_id, "validate_document", {"doc_type": doc, "filename": f})
        if not res.get("ok"):
            return workflows.msg("retake", lang, doc=doc.replace("_", " "), reason=res.get("reason", ""))
        pending = pending[1:]
    if pending:
        key = "doc_ok_more" if files else "docs_wait"
        return workflows.msg(key, lang, doc="document", docs=_docs_label(pending))
    return _ask_approval(case_id, service, wf, lang)


def _ask_approval(case_id, service, wf, lang):
    slot = mock_services.best_slot(service)
    tools.run_tool(case_id, "fill_form", {"data": {"service": service, **wf["slots"]}})
    tools.run_tool(case_id, "request_approval", {"action": f"Submit {service} application"})
    return workflows.msg("approve_ask", lang, service=workflows._t(workflows.WORKFLOWS[service]["title"], lang),
                         office=knowledge.OFFICES[service], slot=f'{slot["date"]} {slot["time"]}')


def _approval_turn(case_id, text, lang):
    word = _norm(text)
    if word in workflows.YES:
        res = finalize(case_id)
        p = res["pass"]
        return workflows.msg("done", lang, ref=res["submission"].get("reference"),
                             bring=_docs_label(p["bring"]), when=p["when"], counter=p["counter"], office=p["office"])
    if word in workflows.NO:
        db.update_case(case_id, status="open", data={"approved": False, "pending_action": None})
        db.set_step(case_id, "approve", "pending")
        return workflows.msg("cancelled", lang)
    return workflows.msg("approve_wait", lang)


def finalize(case_id):
    """The only path that submits. Also used by the UI's Approve button (POST /approve)."""
    tools.approve(case_id)
    sub = tools.run_tool(case_id, "submit_application", {})
    slot = tools.run_tool(case_id, "book_slot", {})
    p = tools.run_tool(case_id, "generate_pass", {})
    return {"submission": sub, "slot": slot, "pass": p}
