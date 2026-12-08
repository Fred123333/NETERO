-- 0007_ai_builder.sql
-- AI builder: richer generation runs (spec, mode, result, errors) + server-side credit debit/refund

alter table public.generation_runs
  add column if not exists mode text not null default 'developer',
  add column if not exists spec jsonb not null default '{}'::jsonb,
  add column if not exists stack text[] not null default '{}',
  add column if not exists result_files jsonb not null default '[]'::jsonb,
  add column if not exists error text,
  add column if not exists project_name text;

create index if not exists generation_runs_status_idx on public.generation_runs (status, created_at desc);

-- Historique des mouvements de crédits (débits / remboursements)
create table if not exists public.generation_credit_ledger (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  run_id        uuid references public.generation_runs(id) on delete set null,
  kind          text not null check (kind in ('debit', 'refund')),
  amount        integer not null check (amount > 0),
  balance_after integer,
  reason        text,
  created_at    timestamptz not null default now()
);

create index if not exists generation_credit_ledger_user_id_idx on public.generation_credit_ledger (user_id, created_at desc);
create index if not exists generation_credit_ledger_run_id_idx on public.generation_credit_ledger (run_id);
-- Un seul remboursement par génération
create unique index if not exists generation_credit_ledger_refund_run_uidx
  on public.generation_credit_ledger (run_id)
  where kind = 'refund' and run_id is not null;

alter table public.generation_credit_ledger enable row level security;

drop policy if exists "generation_credit_ledger_admin_all" on public.generation_credit_ledger;
create policy "generation_credit_ledger_admin_all" on public.generation_credit_ledger
for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "generation_credit_ledger_select_own" on public.generation_credit_ledger;
create policy "generation_credit_ledger_select_own" on public.generation_credit_ledger
for select using ((select auth.uid()) = user_id);

-- Débit atomique des crédits (appelé côté serveur, refuse si solde insuffisant)
create or replace function public.debit_generation_credits(p_cost integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_remaining integer;
  v_max_cost integer := 100;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;
  if p_cost is null or p_cost <= 0 then raise exception 'invalid_cost'; end if;
  if p_cost > v_max_cost then raise exception 'cost_exceeds_max'; end if;

  update public.profiles
     set credits = credits - p_cost,
         updated_at = now()
   where id = v_user
     and status = 'active'
     and credits >= p_cost
  returning credits into v_remaining;

  if not found then raise exception 'insufficient_credits'; end if;

  insert into public.generation_credit_ledger (user_id, kind, amount, balance_after, reason)
  values (v_user, 'debit', p_cost, v_remaining, 'generation_debit');

  return v_remaining;
end;
$$;

-- Remboursement (backend/service_role uniquement), lié à une génération débitée, non duplicable
create or replace function public.refund_generation_credits(p_user_id uuid, p_run_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining integer;
  v_amount integer;
  v_already_refunded boolean;
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role_required';
  end if;
  if p_user_id is null then raise exception 'invalid_user'; end if;
  if p_run_id is null then raise exception 'invalid_run'; end if;

  -- Vérifie que la génération existe, appartient à l'utilisateur et a bien été débitée
  select gr.credits into v_amount
    from public.generation_runs gr
   where gr.id = p_run_id
     and gr.user_id = p_user_id
   for update;

  if not found then raise exception 'run_not_found'; end if;
  if v_amount is null or v_amount <= 0 then raise exception 'run_not_debited'; end if;

  -- Empêche les remboursements multiples pour une même génération
  select exists (
    select 1 from public.generation_credit_ledger
     where run_id = p_run_id and kind = 'refund'
  ) into v_already_refunded;

  if v_already_refunded then
    raise exception 'already_refunded';
  end if;

  update public.profiles
     set credits = credits + v_amount,
         updated_at = now()
   where id = p_user_id
  returning credits into v_remaining;

  if not found then raise exception 'user_not_found'; end if;

  insert into public.generation_credit_ledger (user_id, run_id, kind, amount, balance_after, reason)
  values (p_user_id, p_run_id, 'refund', v_amount, v_remaining, 'generation_refund');

  return v_remaining;
end;
$$;

revoke all on function public.debit_generation_credits(integer) from public;
grant execute on function public.debit_generation_credits(integer) to authenticated;
revoke all on function public.refund_generation_credits(uuid, uuid) from public;
-- refund réservé au backend (service_role) : pas de grant à authenticated

