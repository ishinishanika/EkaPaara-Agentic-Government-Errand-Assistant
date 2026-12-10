# Supabase

- Project: `ekapaara` (ref `vfbzbdozzitgwgmbayok`, region ap-south-1, free tier)
- Migrations applied: `initial_ekapaara_schema`, `backend_support_columns_and_messages`
- RLS is on for every table with no public policies. The backend uses the secret key (`SUPABASE_SERVICE_KEY` in the git-ignored `backend/.env`) over PostgREST; the anon/publishable key can read nothing by design.
- Storage backend is chosen in `app/db.py`: Supabase when `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` are set, otherwise local SQLite. Set `EKAPAARA_FORCE_SQLITE=1` to force SQLite.
- Tests use SQLite by default. `EKAPAARA_LIVE=1 pytest` runs them against Supabase (slow, ~1 min, leaves test rows to delete).
- Not yet done: embed `knowledge_chunks` (pgvector), a private Storage bucket for document photos.
