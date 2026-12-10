import base64
import io
from types import SimpleNamespace as NS
from PIL import Image
from tests.test_flow import c, chat, new_case
from app import db, knowledge


def _png_b64(size=(200, 200), color="white"):
    buf = io.BytesIO()
    Image.new("RGB", size, color=color).save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


def test_real_image_validation_and_audit_redaction():
    cid = new_case()
    good = c.post(f"/api/cases/{cid}/documents", json={
        "doc_type": "nic",
        "filename": "nic_front.png",
        "image_b64": _png_b64((220, 220), "white"),
        "mime": "image/png",
    })
    assert good.status_code == 200 and good.json()["ok"] is True

    dark = c.post(f"/api/cases/{cid}/documents", json={
        "doc_type": "nic",
        "filename": "photo.png",
        "image_b64": _png_b64((220, 220), (5, 5, 5)),
        "mime": "image/png",
    })
    assert dark.status_code == 200 and dark.json()["ok"] is False and "dark" in dark.json()["reason"].lower()

    corrupt = c.post(f"/api/cases/{cid}/documents", json={
        "doc_type": "nic",
        "filename": "bad.png",
        "image_b64": base64.b64encode(b"not-a-real-png").decode(),
        "mime": "image/png",
    })
    assert corrupt.status_code == 200 and corrupt.json()["ok"] is False

    logs = db.store().select("audit_log", {"case_id": cid})
    assert all("<bytes>" in str(row["detail"]) for row in logs if row["action"] == "tool:validate_document")


def test_ocr_document_expiry_and_name_mismatch(monkeypatch):
    from google import genai
    from tests.test_smart import mrz

    expired_mrz = "REPUBLIC OF SRI LANKA\n" + mrz(exp="190101")

    class M:
        def generate_content(self, **kw):
            return NS(text=expired_mrz)

    monkeypatch.setattr(genai, "Client", lambda api_key=None: NS(models=M()))
    monkeypatch.setenv("GEMINI_API_KEY", "fake")
    monkeypatch.setenv("LLM_PROVIDER", "gemini")

    cid = new_case()
    r = c.post(f"/api/cases/{cid}/documents", json={
        "doc_type": "passport",
        "filename": "passport.png",
        "image_b64": _png_b64((220, 220), "white"),
        "mime": "image/png",
    })
    assert r.status_code == 200 and r.json()["ok"] is False and "expired" in r.json()["reason"].lower()


def test_pdf_generation_for_form_and_pass():
    cid = new_case()
    assert c.get(f"/api/cases/{cid}/form.pdf").status_code == 404
    assert c.get(f"/api/cases/{cid}/pass.pdf").status_code == 404

    chat(cid, "I need a transcript from University of Moratuwa 2023")
    chat(cid, "", ["nic.jpg"])
    chat(cid, "", ["receipt.jpg"])

    form_resp = c.get(f"/api/cases/{cid}/form.pdf")
    assert form_resp.status_code == 200
    assert form_resp.headers["content-type"] == "application/pdf"
    assert form_resp.content.startswith(b"%PDF-")

    chat(cid, "YES")
    pass_resp = c.get(f"/api/cases/{cid}/pass.pdf")
    assert pass_resp.status_code == 200
    assert pass_resp.headers["content-type"] == "application/pdf"
    assert pass_resp.content.startswith(b"%PDF-")


def test_trilingual_knowledge_chunks_exist_for_all_services():
    for svc in ("transcript", "police", "nic", "utility"):
        for lang in ("en", "si", "ta"):
            chunks = knowledge.search(svc, lang, k=1)
            assert chunks and chunks[0]["language"] == lang
    assert knowledge.detect_service("எனக்கு காவல்துறை அனுமதி தேவை") == "police"
    assert knowledge.detect_service("හැඳුනුම්පත අලුත් කරන්න ඕන") == "nic"
