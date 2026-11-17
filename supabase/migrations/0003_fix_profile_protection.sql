-- ============================================================
-- NETERO — Correctif : permettre la modification du rôle/plan
-- depuis le SQL Editor ou une clé service_role
-- À exécuter dans Supabase → SQL Editor après 0002_user_data.sql
-- ============================================================
-- Sans ce correctif, `protect_profile_columns()` réinitialise
-- silencieusement role/plan/status/credits/permissions, car
-- `auth.uid()` vaut NULL dans le SQL Editor (donc is_admin() = false).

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
-- Accès admin en lecture aux projets de tous les utilisateurs
-- (nécessaire pour la console d'administration)
-- ============================================================
drop policy if exists "projects_select_admin" on public.projects;
create policy "projects_select_admin"
on public.projects for select
using (public.is_admin());
