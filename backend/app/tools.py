"""Agent tools (proposal section 8). Every call is scoped to ONE case and audited."""
import base64, io, json, re
from . import db, extract, knowledge, mock_services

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

def _norm_name(name):
    return set(re.findall(r"[a-z]+", (name or "").lower()))

def _expected_name(case_row, latest_docs):
    form_name = (case_row.get("data") or {}).get("form", {}).get("full_name")
    if form_name:
        return form_name
    for d in latest_docs.values():
        if isinstance(d, dict) and d.get("extracted_name"):
            return d["extracted_name"]
    aid = (case_row.get("data") or {}).get("account_id")
    if aid:
        rows = db.store().select("accounts", {"id": aid})
        if rows:
            return rows[0].get("full_name")
    return None

def _check_image_bytes(raw, mime):
    """Verify real image/PDF file headers, dimensions, and basic brightness."""
    if mime == "application/pdf":
        if not raw.startswith(b"%PDF-"):
            return False, "File is not a valid PDF document."
        return True, ""
    if mime not in extract.MIMES:
        return False, "Unsupported image format. Use JPG, PNG, WebP, or PDF."
    try:
        from PIL import Image, ImageStat
        with Image.open(io.BytesIO(raw)) as im:
            im.verify()
        with Image.open(io.BytesIO(raw)) as im:
            w, h = im.size
            if w < 80 or h < 80:
                return False, "Image resolution is too small to read clearly. Please retake a closer photo."
            gray = im.convert("L")
            mean_luma = ImageStat.Stat(gray).mean[0]
            if mean_luma < 25:
                return False, "Image is too dark. Please retake in good light."
    except Exception:
        return False, "The uploaded image file appears corrupted or unreadable."
    return True, ""

def validate_document(cid, doc_type, filename="", image_b64="", mime=""):
    c = _case(cid)
    fn = (filename or "").lower()
    extra = {}
    if "blur" in fn or "dark" in fn:
        res = {"ok": False, "reason": "Image is blurry or dim. Please retake in good light."}
    elif "expired" in fn:
        res = {"ok": False, "reason": "Document appears expired."}
    elif image_b64:
        try:
            raw = base64.b64decode(image_b64, validate=True)
        except Exception:
            raw = b""
        if not raw or len(raw) > extract.MAX_IMAGE_BYTES:
            res = {"ok": False, "reason": "File is empty or exceeds the 6 MB limit."}
        else:
            clean_mime = (mime or "").split(";")[0].strip().lower()
            ok_img, img_err = _check_image_bytes(raw, clean_mime)
            if not ok_img:
                res = {"ok": False, "reason": img_err}
            elif clean_mime in extract.MIMES and extract.ocr_available():
                ext = extract.extract(doc_type="auto", image_b64=image_b64, mime=clean_mime)
                fields = ext.get("fields") or {}
                warnings = ext.get("warnings") or []
                expired = [w for w in warnings if "expired" in w.lower()]
                extracted_name = (fields.get("full_name") or {}).get("value")
                expected = _expected_name(c, db.latest_documents(cid))
                if expired:
                    res = {"ok": False, "reason": expired[0]}
                elif extracted_name and expected and not (_norm_name(extracted_name) & _norm_name(expected)):
                    res = {"ok": False, "reason": f"Name on document ({extracted_name}) does not match {expected}."}
                else:
                    if ext.get("doc_type"):
                        extra["detected_type"] = ext["doc_type"]
                    if extracted_name:
                        extra["extracted_name"] = extracted_name
                    extra["verified_fields"] = [k for k, v in fields.items() if v.get("status") in ("verified", "derived")]
                    res = {"ok": True, "reason": "Readable, not expired, and validated via OCR check.", **extra}
            else:
                res = {"ok": True, "reason": "Readable file verified locally (offline check).", "filename": filename}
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

def _draw_wrapped(pdf, text, x, y, max_chars=82, line_h=14):
    words = str(text or "").split()
    line = ""
    for w in words:
        cand = f"{line} {w}".strip()
        if len(cand) > max_chars:
            pdf.drawString(x, y, line)
            y -= line_h
            line = w
        else:
            line = cand
    if line:
        pdf.drawString(x, y, line)
        y -= line_h
    return y

def form_pdf(cid):
    c = _case(cid)
    data = c.get("data") or {}
    form = data.get("form")
    if not form:
        return None
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    pdf = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    pdf.setFillColor(colors.HexColor("#0B6B66"))
    pdf.rect(0, h - 76, w, 76, fill=1, stroke=0)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 17)
    pdf.drawString(42, h - 38, "EkaPaara — Pre-Checked Application Summary (Demo)")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(42, h - 56, f"Case ID: {cid}   |   Service: {c.get('service') or 'general'}   |   Status: {c.get('status')}")

    y = h - 108
    pdf.setFillColor(colors.HexColor("#202A2A"))
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(42, y, "Application Details")
    y -= 20
    pdf.setFont("Helvetica", 10.5)
    for k, v in form.items():
        label = str(k).replace("_", " ").title()
        y = _draw_wrapped(pdf, f"{label}: {v}", 48, y)
        y -= 4

    docs = db.latest_documents(cid)
    if docs:
        y -= 10
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(42, y, "Validated Documents")
        y -= 18
        pdf.setFont("Helvetica", 10)
        for dtype, info in docs.items():
            status = "Verified" if info.get("ok") else "Attention needed"
            y = _draw_wrapped(pdf, f"- {dtype.replace('_', ' ')}: {status} ({info.get('reason', '')})", 48, y)
            y -= 2

    ref = (data.get("submission") or {}).get("reference")
    if ref:
        y -= 10
        pdf.setFont("Helvetica-Bold", 11)
        pdf.drawString(42, y, f"Submission Reference: {ref}")

    pdf.setFont("Helvetica-Oblique", 8.5)
    pdf.setFillColor(colors.HexColor("#5F6B6A"))
    pdf.drawString(42, 36, "Generated by EkaPaara (Demo prototype). Review details carefully before counter submission.")
    pdf.showPage()
    pdf.save()
    return buf.getvalue()

def pass_pdf(cid):
    c = _case(cid)
    p = (c.get("data") or {}).get("pass")
    if not p:
        return None
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    pdf = canvas.Canvas(buf, pagesize=A4)
    w, h = A4

    pdf.setFillColor(colors.HexColor("#0B6B66"))
    pdf.rect(0, h - 88, w, 88, fill=1, stroke=0)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(42, h - 42, "EkaPaara — One-Trip Pass")
    pdf.setFont("Helvetica", 11)
    pdf.drawString(42, h - 64, f"Reference: {p.get('reference') or cid[:8]}   |   Service: {(c.get('service') or '').title()}")

    y = h - 126
    pdf.setFillColor(colors.HexColor("#202A2A"))
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(42, y, "Appointment & Office")
    y -= 20
    pdf.setFont("Helvetica", 11)
    for line in (
        f"Office: {p.get('office', '')}",
        f"Date & Time: {p.get('when', '')}",
        f"Counter: {p.get('counter', '')}",
    ):
        y = _draw_wrapped(pdf, line, 48, y, max_chars=58)
        y -= 4

    qr_png = pass_qr_png(cid)
    if qr_png:
        pdf.drawImage(ImageReader(io.BytesIO(qr_png)), w - 166, h - 226, width=120, height=120, mask="auto")

    y -= 18
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(42, y, "What to Bring (One-Trip Checklist)")
    y -= 20
    pdf.setFont("Helvetica", 10.5)
    for item in p.get("bring") or []:
        y = _draw_wrapped(pdf, f"[ ] {str(item).replace('_', ' ').title()}", 48, y)
        y -= 4

    y -= 12
    pdf.setFillColor(colors.HexColor("#8A5B06"))
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(42, y, "Arrival Instructions:")
    y -= 15
    pdf.setFillColor(colors.HexColor("#202A2A"))
    pdf.setFont("Helvetica", 10)
    _draw_wrapped(pdf, "Arrive 15 minutes before your slot with original documents and this pass.", 42, y)

    pdf.setFont("Helvetica-Oblique", 8.5)
    pdf.setFillColor(colors.HexColor("#5F6B6A"))
    pdf.drawString(42, 36, "EkaPaara Prototype Demo Pass — simulated government appointment & checklist.")
    pdf.showPage()
    pdf.save()
    return buf.getvalue()

def track_status(cid):
    c = _case(cid)
    return {"status": c["status"], "service": c["service"], "steps": db.steps(cid)}

REGISTRY = {"find_process": find_process, "validate_document": validate_document, "fill_form": fill_form,
            "request_approval": request_approval, "submit_application": submit_application,
            "book_slot": book_slot, "generate_pass": generate_pass, "track_status": track_status}

def run_tool(cid, name, args):
    safe_args = {k: ("<bytes>" if k == "image_b64" and v else v) for k, v in (args or {}).items()}
    db.audit(cid, f"tool:{name}", safe_args)
    try:
        return REGISTRY[name](cid, **args)
    except Exception as e:  # isolate failures per tool call
        return {"error": str(e)}
