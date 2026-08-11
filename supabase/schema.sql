-- Z360 Recruiting Pipeline Copilot — schema
-- Run this once in the Supabase SQL editor (Project > SQL Editor > New query).
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE throughout.

create extension if not exists pgcrypto;

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists candidates (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  name text not null,
  email text,
  resume_text text not null,
  stage text not null default 'sourced'
    check (stage in ('sourced', 'screened', 'outreach', 'interview', 'rejected')),
  score int check (score is null or (score >= 0 and score <= 100)),
  score_rationale text,
  outreach_draft text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists agent_tasks (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  description text not null,
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists candidates_job_id_idx on candidates(job_id);
create index if not exists agent_tasks_job_id_idx on agent_tasks(job_id);
create index if not exists messages_job_id_idx on messages(job_id);

-- Keep updated_at current on candidates/agent_tasks.
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists candidates_set_updated_at on candidates;
create trigger candidates_set_updated_at
  before update on candidates
  for each row execute function set_updated_at();

drop trigger if exists agent_tasks_set_updated_at on agent_tasks;
create trigger agent_tasks_set_updated_at
  before update on agent_tasks
  for each row execute function set_updated_at();

-- Realtime: broadcast row changes so the UI updates live as the agent works.
alter publication supabase_realtime add table candidates;
alter publication supabase_realtime add table agent_tasks;

-- RLS: enabled but fully permissive. This is a single-tenant demo with no
-- auth layer (documented limitation — see README). All server-side writes
-- use the service role key, which bypasses RLS entirely; these policies only
-- govern the anon-key client used for read-only queries and Realtime in the
-- browser.
alter table jobs enable row level security;
alter table candidates enable row level security;
alter table agent_tasks enable row level security;
alter table messages enable row level security;

drop policy if exists "public read jobs" on jobs;
create policy "public read jobs" on jobs for select using (true);

drop policy if exists "public read candidates" on candidates;
create policy "public read candidates" on candidates for select using (true);

drop policy if exists "public read agent_tasks" on agent_tasks;
create policy "public read agent_tasks" on agent_tasks for select using (true);

drop policy if exists "public read messages" on messages;
create policy "public read messages" on messages for select using (true);
