-- v4 SC03: fecha o aviso do Security Advisor "Public Can Execute is_admin".
--
-- Problema: is_admin() é SECURITY DEFINER e qualquer papel (public/anon) podia
-- executá-la. A remoção direta do EXECUTE quebra as políticas RLS: elas chamam
-- public.is_admin() e o PostgreSQL verifica o privilégio de EXECUTE do papel
-- chamador no planejamento da consulta — com o revoke, SELECTs do papel anon
-- passavam a falhar com 401 em vez de retornar o conjunto vazio do RLS.
--
-- Correção: as políticas que referenciam is_admin() passam a valer apenas para
-- `to authenticated` (admin e dono são sempre usuários autenticados; service_role
-- ignora RLS). Para o papel anon nenhuma política dessas tabelas se aplica, logo
-- nenhuma expressão com is_admin() é avaliada e o EXECUTE pode ser revogado.
-- O comportamento efetivo não muda: para anon, auth.uid() é null e as políticas
-- antigas já não retornavam linha alguma; agora o filtro acontece sem erro.
--
-- Políticas recriadas com a MESMA expressão, apenas acrescentando TO authenticated:

-- 00002 (13 políticas de leitura "dono ou admin")
drop policy if exists "profiles select own" on public.profiles;
create policy "profiles select own" on public.profiles for select to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "prefs select own" on public.user_preferences;
create policy "prefs select own" on public.user_preferences for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "vehicles select own" on public.vehicles;
create policy "vehicles select own" on public.vehicles for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "mileage select" on public.mileage_records;
create policy "mileage select" on public.mileage_records for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "items select" on public.vehicle_maintenance_items;
create policy "items select" on public.vehicle_maintenance_items for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "records select" on public.maintenance_records;
create policy "records select" on public.maintenance_records for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "expenses select" on public.expenses;
create policy "expenses select" on public.expenses for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "fuel select" on public.fuel_records;
create policy "fuel select" on public.fuel_records for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "documents select" on public.vehicle_documents;
create policy "documents select" on public.vehicle_documents for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "attachments select" on public.attachments;
create policy "attachments select" on public.attachments for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "notifications select" on public.notifications;
create policy "notifications select" on public.notifications for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "reminders select" on public.reminders;
create policy "reminders select" on public.reminders for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "activity select" on public.activity_logs;
create policy "activity select" on public.activity_logs for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- 00003 (suporte)
drop policy if exists "support select own or admin" on public.support_tickets;
create policy "support select own or admin" on public.support_tickets for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "support update admin" on public.support_tickets;
create policy "support update admin" on public.support_tickets for update to authenticated
  using (public.is_admin());

-- 00007 (histórico de intervalos)
drop policy if exists "interval history select own or admin" on public.maintenance_interval_history;
create policy "interval history select own or admin" on public.maintenance_interval_history
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- Revogação do EXECUTE: sem políticas avaliadas por anon, o papel público
-- não precisa mais executar a função. Usuários autenticados mantêm o acesso
-- (necessário às políticas acima).
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
