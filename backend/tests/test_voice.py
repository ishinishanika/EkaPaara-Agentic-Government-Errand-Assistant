import os
import tempfile

os.environ.setdefault("EKAPAARA_LIVE", "")
if not os.environ["EKAPAARA_LIVE"]:
    os.environ["EKAPAARA_FORCE_SQLITE"] = "1"
os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "voice_test.db")
os.environ["LLM_PROVIDER"] = "rules"

from fastapi.testclient import TestClient
from app.main import app

c = TestClient(app)


def test_voice_note_sinhala_tamil_english(monkeypatch):
    monkeypatch.setenv("STT_PROVIDER", "mock")

    # English voice note
    cid_en = c.post("/api/cases", json={"language": "en"}).json()["case_id"]
    r_en = c.post(
        f"/api/cases/{cid_en}/voice",
        files={"file": ("voice.ogg", b"fake-ogg-bytes", "audio/ogg")},
        data={"transcript_hint": "I need my university transcript for overseas studies"},
    )
    assert r_en.status_code == 200
    body_en = r_en.json()
    assert body_en["language"] == "en"
    assert "university" in body_en["reply"].lower()

    # Sinhala voice note
    cid_si = c.post("/api/cases", json={"language": "en"}).json()["case_id"]
    r_si = c.post(
        f"/api/cases/{cid_si}/voice",
        files={"file": ("voice.webm", b"fake-webm-bytes", "audio/webm")},
        data={"transcript_hint": "මගේ degree transcript එක ඕන"},
    )
    assert r_si.status_code == 200
    body_si = r_si.json()
    assert body_si["language"] == "si"
    assert body_si["case"]["language"] == "si"

    # Tamil voice note
    cid_ta = c.post("/api/cases", json={"language": "en"}).json()["case_id"]
    r_ta = c.post(
        f"/api/cases/{cid_ta}/voice",
        files={"file": ("voice.ogg", b"fake-ogg-bytes", "audio/ogg")},
        data={"transcript_hint": "எனக்கு பல்கலைக்கழக transcript தேவை"},
    )
    assert r_ta.status_code == 200
    assert r_ta.json()["language"] == "ta"


def test_voice_note_validation_and_unconfigured(monkeypatch):
    monkeypatch.setenv("STT_PROVIDER", "mock")
    cid = c.post("/api/cases", json={"language": "en"}).json()["case_id"]

    empty_resp = c.post(
        f"/api/cases/{cid}/voice",
        files={"file": ("empty.ogg", b"", "audio/ogg")},
    )
    assert empty_resp.status_code == 422

    bad_mime = c.post(
        f"/api/cases/{cid}/voice",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_mime.status_code == 422

    monkeypatch.setenv("STT_PROVIDER", "none")
    no_key = c.post(
        f"/api/cases/{cid}/voice",
        files={"file": ("voice.ogg", b"fake-bytes", "audio/ogg")},
    )
    assert no_key.status_code == 503


def test_whatsapp_verify_and_audio_webhook(monkeypatch):
    monkeypatch.setenv("WHATSAPP_VERIFY_TOKEN", "eka-verify-123")
    monkeypatch.setenv("STT_PROVIDER", "mock")

    bad = c.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=999")
    assert bad.status_code == 403

    ok = c.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=eka-verify-123&hub.challenge=4242")
    assert ok.status_code == 200
    assert ok.text == "4242"

    payload = {
        "entry": [
            {
                "changes": [
                    {
                        "value": {
                            "messages": [
                                {
                                    "from": "94771234567",
                                    "type": "audio",
                                    "audio": {
                                        "id": "media-001",
                                        "mime_type": "audio/ogg",
                                        "transcript_hint": "I need my university transcript for overseas studies",
                                    },
                                }
                            ]
                        }
                    }
                ]
            }
        ]
    }
    wh = c.post("/api/whatsapp/webhook", json=payload)
    assert wh.status_code == 200
    data = wh.json()
    assert data["received"] is True
    assert len(data["processed"]) == 1
    assert data["processed"][0]["type"] == "audio"
    assert "university" in data["processed"][0]["reply"].lower()
