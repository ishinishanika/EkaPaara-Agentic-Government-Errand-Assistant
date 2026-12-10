-- Supabase / Postgres schema (proposal section 10). Not applied yet.
create extension if not exists vector;
create table users (id uuid primary key default gen_random_uuid(), phone text unique, language text default 'en', consent jsonb default '{}', created_at timestamptz default now());
create table cases (id uuid primary key default gen_random_uuid(), user_id uuid references users(id), service text, status text default 'open', summary text, created_at timestamptz default now());
create table steps (id uuid primary key default gen_random_uuid(), case_id uuid references cases(id) on delete cascade, name text, status text check (status in ('pending','running','done','needs_approval')), result jsonb);
create table documents (id uuid primary key default gen_random_uuid(), case_id uuid references cases(id) on delete cascade, type text, validation_result jsonb, storage_ref text);
create table appointments (id uuid primary key default gen_random_uuid(), case_id uuid references cases(id) on delete cascade, office text, datetime timestamptz, counter text);
create table knowledge_chunks (id uuid primary key default gen_random_uuid(), service text, text text, embedding vector(1024), source_url text, language text);
create table audit_log (id bigserial primary key, case_id uuid, action text, detail jsonb, ts timestamptz default now());
alter table users enable row level security; alter table cases enable row level security; alter table steps enable row level security;
alter table documents enable row level security; alter table appointments enable row level security; alter table audit_log enable row level security;

-- Officer <-> citizen chat about a request (applied to Supabase as migration add_case_chat)
create table case_chat (id uuid primary key default gen_random_uuid(), case_id uuid not null references cases(id) on delete cascade, sender text not null check (sender in ('officer','citizen')), kind text not null default 'chat' check (kind in ('chat','document_issue')), doc text, body text not null check (char_length(body) between 1 and 1000), created_at timestamptz default now());
create index case_chat_case_id_created_at_idx on case_chat (case_id, created_at);
alter table case_chat enable row level security;

-- Citizen accounts (applied to Supabase as migration add_accounts). Passwords are scrypt hashes, never plain text.
create table accounts (id uuid primary key default gen_random_uuid(), email text not null unique, full_name text not null, phone text, nic text, password_hash text not null, language text default 'en', created_at timestamptz default now(), last_login timestamptz);
alter table accounts enable row level security;
