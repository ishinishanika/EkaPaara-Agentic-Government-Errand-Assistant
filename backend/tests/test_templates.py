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
        body = msg.get_content()
        assert body.startswith("Hello Nimali,") and "{" not in body
        assert "Note here." in body and msg["Subject"]
    doc = mailer.build_document_email("pass", "Nimali Perera", "Police clearance", "", b"%PDF-1.4 test", "n@example.com")
    assert doc["Subject"] == "Your OnePath One-Trip Pass" and "{" not in doc.get_body().get_content()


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
        assert "Great news." in msg.get_content()
    finally:
        f.write_text(original, encoding="utf-8")
