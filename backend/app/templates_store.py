"""Loads the editable document and email templates from backend/templates/.

Placeholders are written as {name}. Filling a template with a missing value raises TemplateError,
so a broken template never produces a half-filled email or PDF.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "templates"


class TemplateError(Exception):
    pass


def load_json(rel: str) -> dict:
    return json.loads((ROOT / rel).read_text(encoding="utf-8"))


def load_text(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8").rstrip("\n")


def fill(text: str, **values) -> str:
    try:
        return text.format(**values)
    except KeyError as exc:
        raise TemplateError(f"template is missing a value: {exc}") from exc


def pass_text() -> dict:
    return load_json("documents/pass.json")


def form_text() -> dict:
    return load_json("documents/form.json")


def email_subjects() -> dict:
    return load_json("emails/subjects.json")


def email_body(name: str) -> str:
    """name: decision_approve | decision_reject | decision_request_info | document"""
    return load_text(f"emails/{name}.txt")


def email_html(name: str) -> str:
    """HTML fragment for an email body (see templates/emails/html/)."""
    return load_text(f"emails/html/{name}.html")


def email_layout() -> str:
    return load_text("emails/html/layout.html")
