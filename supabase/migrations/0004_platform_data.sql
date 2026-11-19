-- ============================================================
-- NETERO — Données de plateforme (admin + dashboard)
-- À exécuter dans Supabase → SQL Editor après les migrations 0001-0003
-- ============================================================

create table if not exists public.platform_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users(id) on delete set null
);

create table if not exists public.subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  client      text not null,
  email       text not null,
  plan        text not null,
  seats       text not null default '1 siège',
  license     text not null unique,
  start_date  timestamptz not null default now(),
  end_date    timestamptz,
  amount      numeric(10,2) not null default 0,
  status      text not null default 'Actif',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.payments (
  id              uuid primary key default gen_random_uuid(),
  subscription_id uuid references public.subscriptions(id) on delete set null,
  user_id         uuid references auth.users(id) on delete set null,
  client          text not null,
  email           text not null,
  product         text not null,
  amount          numeric(10,2) not null default 0,
  method          text not null default 'Carte',
  status          text not null default 'Réussi',
  created_at      timestamptz not null default now()
);

create table if not exists public.generation_runs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  project_id       uuid references public.projects(id) on delete set null,
  prompt           text not null default '',
  status           text not null default 'terminé',
  model            text not null default 'netero-engine',
  duration_seconds numeric(10,2) not null default 0,
  credits          integer not null default 0,
  files            integer not null default 0,
  created_at       timestamptz not null default now()
);

create table if not exists public.platform_notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users(id) on delete cascade,
  title      text not null,
  detail     text not null default '',
  category   text not null default 'Système',
  tone       text not null default 'info',
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.api_keys (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null default 'CLI',
  key_prefix   text not null,
  last_used_at timestamptz,
  created_at   timestamptz not null default now(),
  revoked_at   timestamptz
);

create table if not exists public.favorites (
  user_id       uuid not null references auth.users(id) on delete cascade,
  boilerplate_id text not null,
  created_at    timestamptz not null default now(),
  primary key (user_id, boilerplate_id)
);

create table if not exists public.boilerplates (
  id         text primary key,
  title      text not null,
  repo       text not null default '',
  category   text not null default 'SaaS',
  stack      text[] not null default '{}',
  version    text not null default 'v1.0',
  tag        text not null default '',
  price      numeric(10,2) not null default 0,
  status     text not null default 'Publié',
  clones     integer not null default 0,
  thumbnail  text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_models (
  id          text primary key,
  name        text not null,
  engine      text not null default '',
  runtime     text not null default '',
  input_cost  numeric(12,4) not null default 0,
  output_cost numeric(12,4) not null default 0,
  status      text not null default 'En ligne',
  uptime      text not null default '100 %',
  fallback    text not null default '',
  enabled     boolean not null default true
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);
create index if not exists payments_user_id_idx on public.payments (user_id);
create index if not exists payments_created_at_idx on public.payments (created_at desc);
create index if not exists generation_runs_user_id_idx on public.generation_runs (user_id, created_at desc);
create index if not exists platform_notifications_user_id_idx on public.platform_notifications (user_id, created_at desc);
create index if not exists api_keys_user_id_idx on public.api_keys (user_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at before update on public.subscriptions
for each row execute function public.set_updated_at();

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at before update on public.platform_settings
for each row execute function public.set_updated_at();

drop trigger if exists boilerplates_set_updated_at on public.boilerplates;
create trigger boilerplates_set_updated_at before update on public.boilerplates
for each row execute function public.set_updated_at();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.platform_settings enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.generation_runs enable row level security;
alter table public.platform_notifications enable row level security;
alter table public.api_keys enable row level security;
alter table public.favorites enable row level security;
alter table public.boilerplates enable row level security;
alter table public.ai_models enable row level security;

drop policy if exists "platform_settings_admin_all" on public.platform_settings;
create policy "platform_settings_admin_all" on public.platform_settings
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "subscriptions_admin_all" on public.subscriptions;
create policy "subscriptions_admin_all" on public.subscriptions
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions
for select using ((select auth.uid()) = user_id);

drop policy if exists "payments_admin_all" on public.payments;
create policy "payments_admin_all" on public.payments
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "payments_select_own" on public.payments;
create policy "payments_select_own" on public.payments
for select using ((select auth.uid()) = user_id);

drop policy if exists "generation_runs_admin_all" on public.generation_runs;
create policy "generation_runs_admin_all" on public.generation_runs
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "generation_runs_select_own" on public.generation_runs;
create policy "generation_runs_select_own" on public.generation_runs
for select using ((select auth.uid()) = user_id);
drop policy if exists "generation_runs_insert_own" on public.generation_runs;
create policy "generation_runs_insert_own" on public.generation_runs
for insert with check ((select auth.uid()) = user_id);

drop policy if exists "platform_notifications_admin_all" on public.platform_notifications;
create policy "platform_notifications_admin_all" on public.platform_notifications
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "platform_notifications_select_own" on public.platform_notifications;
create policy "platform_notifications_select_own" on public.platform_notifications
for select using ((select auth.uid()) = user_id);
drop policy if exists "platform_notifications_update_own" on public.platform_notifications;
create policy "platform_notifications_update_own" on public.platform_notifications
for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "api_keys_admin_all" on public.api_keys;
create policy "api_keys_admin_all" on public.api_keys
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "api_keys_select_own" on public.api_keys;
create policy "api_keys_select_own" on public.api_keys
for select using ((select auth.uid()) = user_id);
drop policy if exists "api_keys_insert_own" on public.api_keys;
create policy "api_keys_insert_own" on public.api_keys
for insert with check ((select auth.uid()) = user_id);
drop policy if exists "api_keys_update_own" on public.api_keys;
create policy "api_keys_update_own" on public.api_keys
for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "favorites_admin_all" on public.favorites;
create policy "favorites_admin_all" on public.favorites
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "favorites_all_own" on public.favorites;
create policy "favorites_all_own" on public.favorites
for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "boilerplates_admin_all" on public.boilerplates;
create policy "boilerplates_admin_all" on public.boilerplates
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "boilerplates_select_all" on public.boilerplates;
create policy "boilerplates_select_all" on public.boilerplates
for select using (true);

drop policy if exists "ai_models_admin_all" on public.ai_models;
create policy "ai_models_admin_all" on public.ai_models
for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "ai_models_select_all" on public.ai_models;
create policy "ai_models_select_all" on public.ai_models
for select using (true);
