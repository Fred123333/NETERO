-- ============================================================
-- NETERO — Boilerplate Forge (Phase 1)
-- ============================================================

create table if not exists public.boilerplate_jobs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  status         text not null default 'queued' check (status in ('queued','planning','generating','validating','packaging','done','failed')),
  spec           jsonb not null default '{}'::jsonb,
  blueprint      jsonb,
  recipe         text not null default 'saas-starter',
  model          text not null default 'openai/gpt-4o-mini',
  credits        integer not null default 0,
  file_count     integer not null default 0,
  artifact_path  text,
  error          text,
  logs           jsonb not null default '[]'::jsonb,
  started_at     timestamptz,
  finished_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.boilerplate_job_files (
  id         uuid primary key default gen_random_uuid(),
  job_id     uuid not null references public.boilerplate_jobs(id) on delete cascade,
  path       text not null,
  content    text not null default '',
  bytes      integer not null default 0,
  created_at timestamptz not null default now(),
  unique (job_id, path)
);

alter table public.boilerplates
  add column if not exists source text not null default 'manual',
  add column if not exists job_id uuid references public.boilerplate_jobs(id) on delete set null;

create index if not exists boilerplate_jobs_user_id_idx on public.boilerplate_jobs (user_id, created_at desc);
create index if not exists boilerplate_jobs_status_idx on public.boilerplate_jobs (status, created_at desc);
create index if not exists boilerplate_job_files_job_id_idx on public.boilerplate_job_files (job_id);
create index if not exists boilerplates_job_id_idx on public.boilerplates (job_id);

drop trigger if exists boilerplate_jobs_set_updated_at on public.boilerplate_jobs;
create trigger boilerplate_jobs_set_updated_at before update on public.boilerplate_jobs
for each row execute function public.set_updated_at();

alter table public.boilerplate_jobs enable row level security;
alter table public.boilerplate_job_files enable row level security;

drop policy if exists "boilerplate_jobs_admin_all" on public.boilerplate_jobs;
create policy "boilerplate_jobs_admin_all" on public.boilerplate_jobs
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "boilerplate_job_files_admin_all" on public.boilerplate_job_files;
create policy "boilerplate_job_files_admin_all" on public.boilerplate_job_files
for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boilerplates', 'boilerplates', false, 52428800, array['application/zip','application/octet-stream'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "boilerplates_bucket_admin_select" on storage.objects;
create policy "boilerplates_bucket_admin_select" on storage.objects
for select using (bucket_id = 'boilerplates' and public.is_admin());

drop policy if exists "boilerplates_bucket_admin_insert" on storage.objects;
create policy "boilerplates_bucket_admin_insert" on storage.objects
for insert with check (bucket_id = 'boilerplates' and public.is_admin());

drop policy if exists "boilerplates_bucket_admin_update" on storage.objects;
create policy "boilerplates_bucket_admin_update" on storage.objects
for update using (bucket_id = 'boilerplates' and public.is_admin()) with check (bucket_id = 'boilerplates' and public.is_admin());

drop policy if exists "boilerplates_bucket_admin_delete" on storage.objects;
create policy "boilerplates_bucket_admin_delete" on storage.objects
for delete using (bucket_id = 'boilerplates' and public.is_admin());
