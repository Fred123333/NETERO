-- ============================================================
-- NETERO — Boilerplate Forge (Phase 2) : recettes + crédits
-- ============================================================

alter table public.boilerplate_jobs
  add column if not exists credits_reserved integer not null default 0,
  add column if not exists cost_estimate numeric(12,4) not null default 0,
  add column if not exists tokens_input integer not null default 0,
  add column if not exists tokens_output integer not null default 0;

create table if not exists public.credit_ledger (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  job_id     uuid references public.boilerplate_jobs(id) on delete set null,
  amount     integer not null,
  status     text not null default 'reserved' check (status in ('reserved','consumed','refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists credit_ledger_user_id_idx on public.credit_ledger (user_id, created_at desc);
create index if not exists credit_ledger_job_id_idx on public.credit_ledger (job_id);

drop trigger if exists credit_ledger_set_updated_at on public.credit_ledger;
create trigger credit_ledger_set_updated_at before update on public.credit_ledger
for each row execute function public.set_updated_at();

alter table public.credit_ledger enable row level security;

drop policy if exists "credit_ledger_admin_all" on public.credit_ledger;
create policy "credit_ledger_admin_all" on public.credit_ledger
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "credit_ledger_select_own" on public.credit_ledger;
create policy "credit_ledger_select_own" on public.credit_ledger
for select using ((select auth.uid()) = user_id);

-- Le trigger existant protège la colonne credits contre les non-admins.
-- On l'autorise explicitement pendant l'exécution des fonctions de crédits.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('netero.allow_credit_update', true) = 'on' then
    new.role   := old.role;
    new.plan   := old.plan;
    new.status := old.status;
    return new;
  end if;

  if (select auth.uid()) is not null and not public.is_admin() then
    new.role    := old.role;
    new.plan    := old.plan;
    new.status  := old.status;
    new.credits := old.credits;
  end if;
  return new;
end;
$$;

create or replace function public.consume_credits(p_user_id uuid, p_amount integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    select credits into v_balance from public.profiles where id = p_user_id;
    return coalesce(v_balance, 0);
  end if;

  select credits into v_balance from public.profiles where id = p_user_id for update;
  if v_balance is null or v_balance < p_amount then
    return -1;
  end if;

  perform set_config('netero.allow_credit_update', 'on', true);
  update public.profiles set credits = credits - p_amount where id = p_user_id;
  return v_balance - p_amount;
end;
$$;

create or replace function public.reserve_credits(p_user_id uuid, p_amount integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    return true;
  end if;

  select credits into v_balance from public.profiles where id = p_user_id for update;
  if v_balance is null or v_balance < p_amount then
    return false;
  end if;

  perform set_config('netero.allow_credit_update', 'on', true);
  update public.profiles set credits = credits - p_amount where id = p_user_id;
  return true;
end;
$$;

create or replace function public.refund_credits(p_user_id uuid, p_amount integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
begin
  if p_amount <= 0 then
    select credits into v_balance from public.profiles where id = p_user_id;
    return coalesce(v_balance, 0);
  end if;

  perform set_config('netero.allow_credit_update', 'on', true);
  update public.profiles set credits = credits + p_amount where id = p_user_id
  returning credits into v_balance;
  return coalesce(v_balance, 0);
end;
$$;

grant execute on function public.consume_credits(uuid, integer) to authenticated;
grant execute on function public.reserve_credits(uuid, integer) to authenticated;
grant execute on function public.refund_credits(uuid, integer) to authenticated;
