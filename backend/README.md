# OnePath backend

```
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
pytest            # 16 tests, offline, SQLite
```
Docs: http://localhost:8000/docs

## Design: rules-first hybrid (see ../reports/Agent architecture options.md)

| Layer | File | Owns |
|---|---|---|
| Engine | `app/engine.py` | Case state machine: service -> slots -> official requirements -> documents -> approval -> submit/book/pass. Approval is accepted only from the user's exact YES/NO text or `POST /approve`. |
| Workflows | `app/workflows.py` | Per-errand slots, validators, trilingual message templates (Sinhala/Tamil are drafts: get a fluent speaker to review). |
| Language | `app/language.py` | Interprets a message into `{service, slots}`. Uses Gemini/Claude if a key is set, otherwise keyword rules. Has no tools. Output is re-validated by code and can never approve, submit or invent a service. |
| Tools | `app/tools.py` | The eight tools; every call is scoped to one case and audit-logged. |
| Store | `app/db.py` | Supabase (REST, secret key) or local SQLite. |

Provider: `LLM_PROVIDER=gemini|claude|rules`, or auto from whichever key is in `.env`. Any LLM failure falls back to rules.
Privacy: free-tier Gemini may use prompts for training and forbids personal data. Use synthetic documents until on a paid tier or a local model.


## Admin console (officer desk)

Open `admin.html` (served with the frontend, e.g. http://localhost:5173/admin.html) and sign in with `ADMIN_TOKEN` from `backend/.env`.
Officers see every request, its documents, progress and conversation, then **Approve**, **Ask for more info** or **Reject** with a message.
Replies are stored on the case (`data.review`, with history) and appear in the citizen's Helper Bot chat within a few seconds.

- Endpoints (all need the `X-Admin-Token` header): `GET /api/admin/requests`, `GET /api/admin/requests/{id}`, `POST /api/admin/requests/{id}/respond`.
- If `ADMIN_TOKEN` is empty the console is disabled (503). Approve/reject only work after the citizen has submitted; reject and more-info need a message.
- Citizens read only the decision and note: `GET /api/cases/{id}/updates`.
- This is a single shared token, fine for a hackathon demo. For production use per-officer accounts (e.g. Supabase Auth with an officer role).

## Email setup (Gmail App Password)

When an officer approves, rejects or asks for information, a signed-in citizen gets an email. Guest requests have no email address, so they get the in-app message only.

1. Sign in to the Gmail account you created for OnePath.
2. Turn on **2-Step Verification**: Google Account > Security > 2-Step Verification.
3. Create an **App Password**: Google Account > Security > 2-Step Verification > App passwords. Name it `OnePath`, then copy the 16-character password.
4. Add these lines to `backend/.env` (never commit this file):
   ```
   SMTP_USER=yourname@gmail.com
   SMTP_PASSWORD=abcdefghijklmnop
   MAIL_FROM=OnePath <yourname@gmail.com>
   APP_URL=http://localhost:5173
   ```
5. Restart the backend. Approve a request for a signed-in test account and check the inbox.

Limits: a personal Gmail account sends about 500 emails a day, and the sender name shows your Gmail address. Use a transactional email service before a real launch.
If `SMTP_USER` is empty, emails are skipped. Set `EMAIL_LOG=1` to print them to the server log instead.
