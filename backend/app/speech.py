"""Speech-to-text module for EkaPaara voice notes (Sinhala, Tamil, English).

Supports:
- Gemini multimodal audio transcription (GEMINI_API_KEY)
- OpenAI Whisper transcription (OPENAI_API_KEY)
- Deterministic/mock fallback for offline tests (STT_PROVIDER=mock)
"""
import json
import os
import re

MAX_AUDIO_BYTES = 16 * 1024 * 1024  # 16 MB WhatsApp / web voice-note limit
ALLOWED_MIME_PREFIXES = ("audio/", "video/webm", "application/ogg")

TRANSCRIBE_PROMPT = (
    "Transcribe this voice note accurately. The speaker may use Sinhala, Tamil, English, or a mix. "
    "Return ONLY valid JSON: {\"transcript\": \"<exact spoken text>\", \"language\": \"si|ta|en\"}. "
    "Do not translate; keep the spoken words in their original language/script."
)


class SpeechError(Exception):
    """Raised when audio validation or transcription fails."""


def provider():
    forced = (os.getenv("STT_PROVIDER") or "").lower().strip()
    if forced in ("gemini", "whisper", "mock", "none"):
        return forced
    if os.getenv("GEMINI_API_KEY"):
        return "gemini"
    if os.getenv("OPENAI_API_KEY"):
        return "whisper"
    return "none"


def validate_audio(audio_bytes: bytes, mime_type: str = "audio/ogg") -> str:
    if not audio_bytes:
        raise SpeechError("Voice note is empty.")
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise SpeechError("Voice note exceeds 16 MB limit.")
    clean_mime = (mime_type or "audio/ogg").split(";")[0].strip().lower()
    if not any(clean_mime.startswith(p) for p in ALLOWED_MIME_PREFIXES):
        raise SpeechError(f"Unsupported audio format: {clean_mime}")
    return clean_mime


def _detect_script_lang(text: str, fallback: str = "en") -> str:
    if re.search(r"[\u0D80-\u0DFF]", text):
        return "si"
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta"
    return fallback if fallback in ("si", "ta", "en") else "en"


def _parse_json(raw: str):
    m = re.search(r"\{.*\}", raw or "", re.S)
    return json.loads(m.group(0)) if m else None


def _transcribe_gemini(audio_bytes: bytes, mime_type: str, language: str):
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    model = os.getenv("GEMINI_STT_MODEL") or os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    resp = client.models.generate_content(
        model=model,
        contents=[
            TRANSCRIBE_PROMPT + f" Language hint: {language}.",
            types.Part.from_bytes(data=audio_bytes, mime_type=mime_type),
        ],
        config=types.GenerateContentConfig(response_mime_type="application/json"),
    )
    parsed = _parse_json(resp.text) or {}
    text = (parsed.get("transcript") or "").strip()
    if not text:
        raise SpeechError("Could not understand the voice note. Please speak clearly and try again.")
    lang = parsed.get("language")
    if lang not in ("si", "ta", "en"):
        lang = _detect_script_lang(text, language)
    return {"transcript": text, "language": lang, "provider": "gemini"}


def _transcribe_whisper(audio_bytes: bytes, mime_type: str, language: str):
    import httpx

    ext = mime_type.split("/")[-1] if "/" in mime_type else "ogg"
    data = {"model": os.getenv("WHISPER_MODEL", "whisper-1")}
    if language in ("si", "ta", "en"):
        data["language"] = language
    resp = httpx.post(
        "https://api.openai.com/v1/audio/transcriptions",
        headers={"Authorization": f"Bearer {os.getenv('OPENAI_API_KEY')}"},
        data=data,
        files={"file": (f"voice.{ext}", audio_bytes, mime_type)},
        timeout=25.0,
    )
    resp.raise_for_status()
    text = (resp.json().get("text") or "").strip()
    if not text:
        raise SpeechError("Could not understand the voice note. Please speak clearly and try again.")
    return {
        "transcript": text,
        "language": _detect_script_lang(text, language),
        "provider": "whisper",
    }


def transcribe(audio_bytes: bytes, mime_type: str = "audio/ogg", language: str = "en", hint: str = ""):
    """Transcribe voice-note bytes into {"transcript", "language", "provider"}."""
    clean_mime = validate_audio(audio_bytes, mime_type)
    prov = provider()

    if prov == "gemini":
        return _transcribe_gemini(audio_bytes, clean_mime, language)
    if prov == "whisper":
        return _transcribe_whisper(audio_bytes, clean_mime, language)
    if prov == "mock":
        text = (hint or "").strip() or "I need my university transcript for overseas studies"
        return {
            "transcript": text,
            "language": _detect_script_lang(text, language),
            "provider": "mock",
        }

    raise SpeechError(
        "Speech-to-text is not configured on the server (set GEMINI_API_KEY or OPENAI_API_KEY)."
    )
