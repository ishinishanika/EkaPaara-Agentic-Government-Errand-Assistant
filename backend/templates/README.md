# OnePath document and email templates

Edit the wording here. The app reads these files every time it sends an email or builds a PDF, so
you don't need to change any Python code. Restart the backend after editing, to be safe.

## Files

| File | Used for |
|---|---|
| `documents/pass.json` | Text on the One-Trip Pass PDF (titles, headings, footer) |
| `documents/form.json` | Text on the application summary PDF |
| `emails/subjects.json` | Email subject lines and the names of the documents |
| `emails/decision_approve.txt` | Email when an officer approves a request |
| `emails/decision_reject.txt` | Email when an officer rejects a request |
| `emails/decision_request_info.txt` | Email when an officer asks for more information |
| `emails/document.txt` | Email that carries a PDF attachment |
| `samples/` | Example output: real PDFs and example `.eml` emails you can open in any mail app |

## Placeholders

Words in `{braces}` are filled in by the app. Keep the names exactly as they are.

- Emails: `{first_name}`, `{service}`, `{reference_line}`, `{note_block}`, `{app_url}`, `{label}`
- Pass PDF: `{reference}`, `{service}`, `{office}`, `{when}`, `{counter}`
- Summary PDF: `{case_id}`, `{service}`, `{status}`, `{reference}`
- Subjects: `{label}`, `{reference_suffix}`

If a placeholder is missing or misspelt, the app refuses to send that email (it reports a template error
instead of sending half-filled text).

## Checking a change

Run the template tests from the `backend` folder:

```
.venv\Scripts\python -m pytest tests/test_templates.py -q
```

Lines in `.json` files must stay in the JSON format: keep the quotes and commas. The `_help` entries are notes and are ignored by the app.
