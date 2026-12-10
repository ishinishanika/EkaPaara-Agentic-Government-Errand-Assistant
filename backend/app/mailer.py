"""Email to citizens: officer decisions, documents, password reset and welcome.

Each email is sent in two versions: a styled HTML version and a plain-text version, so every mail app can show it.
Subjects and wording come from backend/templates/emails/ (edit the files there, not here).

Uses Gmail SMTP with an App Password (see "Email setup" in backend/README.md). Configure in backend/.env:
  SMTP_USER=yourname@gmail.com
  SMTP_PASSWORD=<16-character App Password, no spaces>
  SMTP_HOST=smtp.gmail.com      (optional, default)
  SMTP_PORT=587                 (optional, default)
  MAIL_FROM=OnePath <yourname@gmail.com>   (optional, defaults to SMTP_USER)
  APP_URL=http://localhost:5173 (optional, link shown in the email)

If SMTP is not configured, emails are skipped (and printed to the log when EMAIL_LOG=1).
Email failures never block an officer's decision: the caller logs the result and carries on.
"""
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage
from html import escape

from . import templates_store as T

log = logging.getLogger("ekapaara.mail")

DECISIONS = ("approve", "reject", "request_info")
ACCOUNT_EMAILS = ("password_reset", "welcome")


def configured() -> bool:
    return bool(os.getenv("SMTP_USER") and os.getenv("SMTP_PASSWORD"))


def _sender() -> str:
    return os.getenv("MAIL_FROM") or os.getenv("SMTP_USER") or "noreply@onepath.local"


def _app_url() -> str:
    return os.getenv("APP_URL", "http://localhost:5173")


def _first_name(name: str) -> str:
    return (name or "there").split(" ")[0]


# ---------- HTML building blocks (every user-supplied value is escaped) ----------

def _info_card(rows) -> str:
    cells = "".join(
        f'<tr><td style="padding:6px 0;color:#4E6665;font-size:13px;width:110px;vertical-align:top;">{escape(k)}</td>'
        f'<td style="padding:6px 0;font-weight:700;color:#0B2E2D;font-size:15px;">{escape(v)}</td></tr>'
        for k, v in rows if v
    )
    if not cells:
        return ""
    return ('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" '
            'style="background-color:#F7FBFA;border:1px solid #D2E3E1;border-radius:16px;margin:18px 0;">'
            '<tr><td style="padding:14px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
            f'{cells}</table></td></tr></table>')


def _note_block(note: str) -> str:
    if not note:
        return ""
    return ('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 0;">'
            '<tr><td style="background-color:#FFF3D6;border-left:4px solid #FFB627;border-radius:12px;padding:14px 16px;">'
            '<div style="font-size:12px;font-weight:700;color:#7A4E00;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">Officer&#39;s note</div>'
            f'<div style="font-size:15px;line-height:1.6;color:#0B2E2D;white-space:pre-line;">{escape(note)}</div>'
            '</td></tr></table>')


def _button(label: str, url: str) -> str:
    if not url:
        return ""
    return ('<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 4px;"><tr>'
            '<td style="background-color:#FFB627;border-radius:999px;">'
            f'<a href="{escape(url, quote=True)}" style="display:inline-block;padding:14px 26px;font-weight:800;'
            'font-size:16px;color:#073B3A;text-decoration:none;">'
            f'{escape(label)}</a></td></tr></table>')


def _html_page(fragment: str, title: str, preheader: str, **values) -> str:
    content = T.fill(T.email_html(fragment), **values)
    return T.fill(T.email_layout(), title=escape(title), preheader=escape(preheader),
                  content=content, app_url=escape(_app_url(), quote=True))


def _set_bodies(msg: EmailMessage, text: str, html: str) -> EmailMessage:
    msg.set_content(text)
    msg.add_alternative(html, subtype="html")
    return msg


# ---------- builders ----------

def build_decision_email(action: str, name: str, service: str, reference: str, note: str, to: str) -> EmailMessage:
    """An officer decision (approve, reject or request more information)."""
    if action not in DECISIONS:
        raise ValueError(f"unknown decision: {action}")
    subject = T.email_subjects()[action]
    first = _first_name(name)
    text = T.fill(
        T.email_body(f"decision_{action}"),
        first_name=first,
        service=service,
        reference_line=f"Reference: {reference}\n" if reference else "",
        note_block=f"\nOfficer's note:\n{note}\n" if note else "",
        app_url=_app_url(),
    )
    html = _html_page(
        f"decision_{action}", subject, f"{service}" + (f" · {reference}" if reference else ""),
        first_name=escape(first),
        info_card=_info_card([("Service", service), ("Reference", reference)]),
        note_block=_note_block(note),
        button=_button("Open OnePath", _app_url()),
    )
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, _sender(), to
    return _set_bodies(msg, text, html)


def build_document_email(document: str, name: str, service: str, reference: str, pdf: bytes, to: str) -> EmailMessage:
    """A PDF (One-Trip Pass or application summary) sent as an attachment."""
    subjects = T.email_subjects()
    labels = subjects.get("document_labels", {})
    if document not in labels:
        raise ValueError(f"unknown document: {document}")
    label = labels[document]
    first = _first_name(name)
    filename = f"OnePath-{document}-{reference or 'request'}.pdf"
    subject = T.fill(subjects["document"], label=label,
                     reference_suffix=f" ({reference})" if reference else "")
    text = T.fill(
        T.email_body("document"),
        first_name=first, label=label, service=service,
        reference_line=f"Reference: {reference}\n\n" if reference else "",
    )
    html = _html_page(
        "document", subject, f"Your {label} is attached",
        first_name=escape(first), label=escape(label), service=escape(service),
        info_card=_info_card([("Service", service), ("Reference", reference)]),
        filename=escape(filename),
    )
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, _sender(), to
    _set_bodies(msg, text, html)
    msg.add_attachment(pdf, maintype="application", subtype="pdf", filename=filename)
    return msg


def build_account_email(kind: str, name: str, to: str, link: str = "") -> EmailMessage:
    """Password reset (with a one-time link) or welcome."""
    if kind not in ACCOUNT_EMAILS:
        raise ValueError(f"unknown account email: {kind}")
    subject = T.email_subjects()[kind]
    first = _first_name(name)
    text = T.fill(T.email_body(kind), first_name=first, link=link, app_url=_app_url())
    html = _html_page(
        kind, subject, "Your OnePath account",
        first_name=escape(first),
        button=_button("Choose a new password" if kind == "password_reset" else "Start my first errand",
                       link if kind == "password_reset" else _app_url()),
    )
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, _sender(), to
    return _set_bodies(msg, text, html)


def send_email(msg: EmailMessage) -> str:
    """Send one message. Returns 'sent', 'skipped' or 'failed'."""
    if not configured():
        if os.getenv("EMAIL_LOG") == "1":
            log.warning("EMAIL (not sent, SMTP not configured):\n%s", msg.get_body(("plain",)).get_content())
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
