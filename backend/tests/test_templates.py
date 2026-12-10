import pytest
from app import mailer, templates_store as T


def test_all_document_templates_load_and_have_their_placeholders():
    p = T.pass_text()
    f = T.form_text()
    assert p["title"].startswith("OnePath") and "{reference}" in p["header"]
    assert len(p["appointment_lines"]) == 3
    assert f["title"] and "{case_id}" in f["header"]


def test_email_templates_fill_without_missing_values():
    for action in mailer.DECISIONS:
        msg = mailer.build_decision_email(action, "Nimali Perera", "University transcript", "EP-1", "Note here.", "n@example.com")
        body = msg.get_body(("plain",)).get_content()
        assert body.startswith("Hello Nimali,") and "{" not in body
        assert "Note here." in body and msg["Subject"]
    doc = mailer.build_document_email("pass", "Nimali Perera", "Police clearance", "", b"%PDF-1.4 test", "n@example.com")
    assert doc["Subject"] == "Your OnePath One-Trip Pass" and "{" not in doc.get_body(("plain",)).get_content()


def test_missing_template_value_is_reported_not_sent():
    with pytest.raises(T.TemplateError):
        T.fill("Hello {first_name}, {missing_value}", first_name="A")


def test_template_text_can_be_changed_without_code(tmp_path, monkeypatch):
    # Editing a template file changes the rendered email; the loader reads the file each time.
    f = T.ROOT / "emails" / "decision_approve.txt"
    original = f.read_text(encoding="utf-8")
    try:
        f.write_text(original.replace("Good news.", "Great news."), encoding="utf-8")
        msg = mailer.build_decision_email("approve", "A B", "X", "", "", "a@example.com")
        assert "Great news." in msg.get_body(("plain",)).get_content()
    finally:
        f.write_text(original, encoding="utf-8")


def test_every_email_has_a_plain_and_an_html_version():
    msg = mailer.build_decision_email("approve", "Nimali Perera", "University transcript", "EP-1", "", "n@example.com")
    assert msg.get_body(("plain",)) is not None and msg.get_body(("html",)) is not None
    html = msg.get_body(("html",)).get_content()
    assert "<!doctype html>" in html.lower() and "OnePath" in html and "Open OnePath" in html
    assert "{" not in html and "}" not in html


def test_officer_note_and_names_are_escaped_in_html():
    evil = '<script>alert("x")</script> & "quotes"'
    msg = mailer.build_decision_email("reject", "<b>Nimali</b> Perera", "Police clearance", "", evil, "n@example.com")
    html = msg.get_body(("html",)).get_content()
    assert "<script>" not in html and "<b>Nimali</b>" not in html
    assert "&lt;script&gt;" in html and "&amp;" in html
    # the plain-text version keeps the note as written
    assert evil in msg.get_body(("plain",)).get_content()


def test_document_email_keeps_its_pdf_and_has_both_versions():
    msg = mailer.build_document_email("form", "Nimali Perera", "ID card (NIC)", "EP-9", b"%PDF-1.4 x", "n@example.com")
    names = [p.get_filename() for p in msg.iter_attachments()]
    assert names == ["OnePath-form-EP-9.pdf"]
    assert msg.get_body(("html",)) is not None and "PDF attached" in msg.get_body(("html",)).get_content()
