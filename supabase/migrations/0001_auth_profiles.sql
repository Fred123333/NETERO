-- ============================================================
-- NETERO — Authentification : profils utilisateurs
-- À exécuter dans Supabase → SQL Editor
-- (ou via `supabase db push` si la CLI est utilisée)
-- ============================================================

-- Types stables côté base (l'UI affiche ses propres libellés)
create type public.user_role   as enum ('user', 'admin');
create type public.user_plan   as enum ('free', 'pro', 'lifetime');
create type public.user_status as enum ('active', 'suspended', 'pending');

-- ============================================================
-- 1. Table profiles (complète auth.users)
-- ============================================================
create table public.profiles (
  id                 uuid primary key references auth.users(id) on delete cascade,
  email              text,
  full_name          text,
  username           text,
  avatar_url         text,
  bio                text,
  phone              text,
  location           text,
  website            text,
  organization       text,
  role               public.user_role   not null default 'user',
  plan               public.user_plan   not null default 'free',
  status             public.user_status not null default 'active',
  credits            integer            not null default 0 check (credits >= 0),
  two_factor_enabled boolean            not null default false,
  last_login_at      timestamptz,
  created_at         timestamptz        not null default now(),
  updated_at         timestamptz        not null default now()
);

create index profiles_email_idx on public.profiles (email);
create index profiles_role_idx  on public.profiles (role);

-- ============================================================
-- 2. updated_at automatique
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ============================================================
-- 3. Création automatique du profil à l'inscription
--    (email, Google, GitHub…)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, username, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    coalesce(new.raw_user_meta_data->>'user_name', new.raw_user_meta_data->>'preferred_username'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- 4. Synchronisation de l'email si l'utilisateur le change
-- ============================================================
create or replace function public.handle_user_email_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute function public.handle_user_email_update();

-- ============================================================
-- 5. Row Level Security
-- ============================================================
alter table public.profiles enable row level security;

-- Évite la récursion RLS (security definer = bypass RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create policy "profiles_select_own"
on public.profiles for select
using ((select auth.uid()) = id);

create policy "profiles_select_admin"
on public.profiles for select
using (public.is_admin());

create policy "profiles_update_own"
on public.profiles for update
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "profiles_update_admin"
on public.profiles for update
using (public.is_admin());

-- Empêche un utilisateur de s'auto-promouvoir admin / changer son plan
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null and not public.is_admin() then
    new.role    := old.role;
    new.plan    := old.plan;
    new.status  := old.status;
    new.credits := old.credits;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_columns
before update on public.profiles
for each row execute function public.protect_profile_columns();

-- ============================================================
-- 6. (Optionnel) Passer un utilisateur en admin
--    À exécuter manuellement dans le SQL Editor.
-- ============================================================
-- update public.profiles set role = 'admin' where email = 'vous@exemple.com';
