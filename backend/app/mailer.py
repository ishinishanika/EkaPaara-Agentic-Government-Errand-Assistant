"""Email to citizens about officer decisions and documents.

Uses Gmail SMTP with an App Password (see "Email setup" in backend/README.md). Configure in backend/.env:
  SMTP_USER=yourname@gmail.com
  SMTP_PASSWORD=<16-character App Password, no spaces>
  SMTP_HOST=smtp.gmail.com      (optional, default)
  SMTP_PORT=587                 (optional, default)
  MAIL_FROM=OnePath <yourname@gmail.com>   (optional, defaults to SMTP_USER)
  APP_URL=http://localhost:5173 (optional, link shown in the email)

Subjects and bodies come from backend/templates/emails/ (edit the text there, not here).
If SMTP is not configured, emails are skipped (and printed to the log when EMAIL_LOG=1).
Email failures never block an officer's decision: the caller logs the result and carries on.
"""
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage

from . import templates_store as T

log = logging.getLogger("ekapaara.mail")

DECISIONS = ("approve", "reject", "request_info")


def configured() -> bool:
    return bool(os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"))


def _sender() -> str:
    return os.getenv("MAIL_FROM") or os.getenv("SMTP_USER") or "noreply@onepath.local"


def _first_name(name: str) -> str:
    return (name or "there").split(" ")[0]


def build_decision_email(action: str, name: str, service: str, reference: str, note: str, to: str) -> EmailMessage:
    """Return an EmailMessage for an officer decision, built from the templates."""
    if action not in DECISIONS:
        raise ValueError(f"unknown decision: {action}")
    subjects = T.email_subjects()
    body = T.fill(
        T.email_body(f"decision_{action}"),
        first_name=_first_name(name),
        service=service,
        reference_line=f"Reference: {reference}\n" if reference else "",
        note_block=f"\nOfficer's note:\n{note}\n" if note else "",
        app_url=os.getenv("APP_URL", "http://localhost:5173"),
    )
    msg = EmailMessage()
    msg["Subject"] = subjects[action]
    msg["From"] = _sender()
    msg["To"] = to
    msg.set_content(body)
    return msg


def build_document_email(document: str, name: str, service: str, reference: str, pdf: bytes, to: str) -> EmailMessage:
    """Email a PDF (One-Trip Pass or application summary) as an attachment, built from the templates."""
    subjects = T.email_subjects()
    labels = subjects.get("document_labels", {})
    if document not in labels:
        raise ValueError(f"unknown document: {document}")
    label = labels[document]
    body = T.fill(
        T.email_body("document"),
        first_name=_first_name(name),
        label=label,
        service=service,
        reference_line=f"Reference: {reference}\n\n" if reference else "",
    )
    msg = EmailMessage()
    msg["Subject"] = T.fill(
        subjects["document"],
        label=label,
        reference_suffix=f" ({reference})" if reference else "",
    )
    msg["From"] = _sender()
    msg["To"] = to
    msg.set_content(body)
    msg.add_attachment(pdf, maintype="application", subtype="pdf",
                       filename=f"OnePath-{document}-{reference or 'request'}.pdf")
    return msg


def send_email(msg: EmailMessage) -> str:
    """Send one message. Returns 'sent', 'skipped' or 'failed'."""
    if not configured():
        if os.getenv("EMAIL_LOG") == "1":
            log.warning("EMAIL (not sent, SMTP not configured):\n%s", msg.get_content())
        return "skipped"
    host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    port = int(os.getenv("SMTP_PORT", "587"))
    try:
        with smtplib.SMTP(host, port, timeout=15) as s:
            s.starttls(context=ssl.create_default_context())
            s.login(os.getenv("SMTP_USER"), os.getenv("SMTP_PASSWORD"))
            s.send_message(msg)
        return "sent"
    except (smtplib.SMTPException, OSError) as exc:
        log.error("email failed: %s", exc)
        return "failed"


ACCOUNT_EMAILS = ("password_reset", "welcome")


def build_account_email(kind: str, name: str, to: str, link: str = "") -> EmailMessage:
    """Account emails: password reset (with a one-time link) and welcome. Text comes from the templates."""
    if kind not in ACCOUNT_EMAILS:
        raise ValueError(f"unknown account email: {kind}")
    subjects = T.email_subjects()
    body = T.fill(
        T.email_body(kind),
        first_name=_first_name(name),
        link=link,
        app_url=os.getenv("APP_URL", "http://localhost:5173"),
    )
    msg = EmailMessage()
    msg["Subject"] = subjects[kind]
    msg["From"] = _sender()
    msg["To"] = to
    msg.set_content(body)
    return msg
