-- ============================================================
-- NETERO — Données utilisateur : projets, préférences, permissions
-- À exécuter dans Supabase → SQL Editor après 0001_auth_profiles.sql
-- ============================================================

alter table public.profiles
  add column if not exists preferences jsonb not null default '{"theme":"dark","language":"fr","density":"comfort","notifications":{"generation":true,"boilerplates":true,"security":true,"weekly":false}}'::jsonb,
  add column if not exists permissions jsonb not null default '{"view":true,"edit":true,"add":true}'::jsonb;

-- Les permissions restent gérées par un admin, les préférences appartiennent à l'utilisateur.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    new.role        := old.role;
    new.plan        := old.plan;
    new.status      := old.status;
    new.credits     := old.credits;
    new.permissions := old.permissions;
  end if;
  return new;
end;
$$;

-- ============================================================
-- Projets de l'utilisateur
-- ============================================================
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  description text,
  category    text not null default 'SaaS',
  version     text not null default 'v1.0',
  stack       text[] not null default '{}',
  status      text not null default 'brouillon',
  tone        text not null default 'neutral',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id, updated_at desc);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own"
on public.projects for select
using ((select auth.uid()) = user_id);

drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own"
on public.projects for insert
with check ((select auth.uid()) = user_id);

drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own"
on public.projects for update
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_delete_own"
on public.projects for delete
using ((select auth.uid()) = user_id);

-- ============================================================
-- Avatars (Storage)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read"
on storage.objects for select
using (bucket_id = 'avatars');

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own"
on storage.objects for insert
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own"
on storage.objects for update
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own"
on storage.objects for delete
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
