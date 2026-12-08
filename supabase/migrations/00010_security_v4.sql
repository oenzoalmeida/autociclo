-- ============================================================================
-- AutoCiclo: correcoes da auditoria de seguranca v4 (itens 02, 05 e 14)
--
-- Item 02 (IDOR/BOLA): policies de UPDATE ganham WITH CHECK; INSERT/UPDATE
-- passam a validar a posse do vehicle_id (e do maintenance_item_id em
-- maintenance_record_items), impedindo referencia cruzada entre contas.
--
-- Item 05 (valores/quantidades): CHECKs de valores positivos/nao negativos.
-- Confirmado no banco real antes de criar (07/12/2026): constraints
-- existentes cobriam apenas vehicles/user_roles/support_tickets e nenhuma
-- linha existente viola os novos CHECKs (contagens = 0). SEM regra de
-- monotonicidade de quilometragem: registros retroativos e correcoes
-- continuam permitidos.
--
-- Item 14 (Advisor): search_path fixo (vazio) nas funcoes que faltavam;
-- os corpos ja usam referencias qualificadas por schema.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Posse/acesso a veiculo sem recursao de RLS (security definer)
-- ---------------------------------------------------------------------------
create or replace function public.user_can_access_vehicle(p_vehicle_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.vehicles v
    where v.id = p_vehicle_id
      and (
        v.user_id = auth.uid()
        or exists (
          select 1 from public.vehicle_members vm
          where vm.vehicle_id = v.id and vm.user_id = auth.uid()
        )
      )
  );
$$;

revoke all on function public.user_can_access_vehicle(uuid) from public, anon;
grant execute on function public.user_can_access_vehicle(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. CHECKs de valores (sem monotonicidade de quilometragem)
-- ---------------------------------------------------------------------------
alter table public.expenses drop constraint if exists expenses_amount_pos;
alter table public.expenses add constraint expenses_amount_pos check (amount > 0);
alter table public.expenses drop constraint if exists expenses_mileage_nn;
alter table public.expenses add constraint expenses_mileage_nn check (mileage is null or mileage >= 0);

alter table public.fuel_records drop constraint if exists fuel_liters_pos;
alter table public.fuel_records add constraint fuel_liters_pos check (liters > 0);
alter table public.fuel_records drop constraint if exists fuel_cost_nn;
alter table public.fuel_records add constraint fuel_cost_nn check (total_cost >= 0 and price_per_liter >= 0);
alter table public.fuel_records drop constraint if exists fuel_mileage_nn;
alter table public.fuel_records add constraint fuel_mileage_nn check (mileage >= 0);

alter table public.mileage_records drop constraint if exists mileage_values_nn;
alter table public.mileage_records add constraint mileage_values_nn check (mileage >= 0 and previous_mileage >= 0);

alter table public.maintenance_records drop constraint if exists maint_values_nn;
alter table public.maintenance_records add constraint maint_values_nn check (total_amount >= 0 and mileage >= 0);

alter table public.vehicle_maintenance_items drop constraint if exists items_last_done_nn;
alter table public.vehicle_maintenance_items add constraint items_last_done_nn check (last_done_mileage is null or last_done_mileage >= 0);

alter table public.vehicle_documents drop constraint if exists docs_amount_nn;
alter table public.vehicle_documents add constraint docs_amount_nn check (amount is null or amount >= 0);

alter table public.reminders drop constraint if exists reminders_amount_nn;
alter table public.reminders add constraint reminders_amount_nn check (amount is null or amount >= 0);

alter table public.maintenance_record_items drop constraint if exists rec_items_amount_nn;
alter table public.maintenance_record_items add constraint rec_items_amount_nn check (amount is null or amount >= 0);

-- ---------------------------------------------------------------------------
-- 3. Policies: posse de vehicle_id nos INSERTs e WITH CHECK nos UPDATEs
-- ---------------------------------------------------------------------------

-- mileage_records
drop policy if exists "mileage insert" on public.mileage_records;
create policy "mileage insert" on public.mileage_records for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- vehicle_maintenance_items
drop policy if exists "items insert" on public.vehicle_maintenance_items;
create policy "items insert" on public.vehicle_maintenance_items for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "items update" on public.vehicle_maintenance_items;
create policy "items update" on public.vehicle_maintenance_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- maintenance_records
drop policy if exists "records insert" on public.maintenance_records;
create policy "records insert" on public.maintenance_records for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "records update" on public.maintenance_records;
create policy "records update" on public.maintenance_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- maintenance_record_items: valida posse do registro E do item de manutencao
drop policy if exists "record items insert" on public.maintenance_record_items;
create policy "record items insert" on public.maintenance_record_items for insert with check (
  exists (select 1 from public.maintenance_records mr where mr.id = record_id and mr.user_id = auth.uid())
  and exists (select 1 from public.vehicle_maintenance_items vmi where vmi.id = maintenance_item_id and vmi.user_id = auth.uid())
);

-- expenses
drop policy if exists "expenses insert" on public.expenses;
create policy "expenses insert" on public.expenses for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "expenses update" on public.expenses;
create policy "expenses update" on public.expenses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- fuel_records
drop policy if exists "fuel insert" on public.fuel_records;
create policy "fuel insert" on public.fuel_records for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "fuel update" on public.fuel_records;
create policy "fuel update" on public.fuel_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- vehicle_documents
drop policy if exists "documents insert" on public.vehicle_documents;
create policy "documents insert" on public.vehicle_documents for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "documents update" on public.vehicle_documents;
create policy "documents update" on public.vehicle_documents for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- attachments
drop policy if exists "attachments insert" on public.attachments;
create policy "attachments insert" on public.attachments for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- notifications (vehicle_id opcional)
drop policy if exists "notifications insert" on public.notifications;
create policy "notifications insert" on public.notifications for insert
  with check (auth.uid() = user_id and (vehicle_id is null or public.user_can_access_vehicle(vehicle_id)));
drop policy if exists "notifications update" on public.notifications;
create policy "notifications update" on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (vehicle_id is null or public.user_can_access_vehicle(vehicle_id)));

-- reminders
drop policy if exists "reminders insert" on public.reminders;
create policy "reminders insert" on public.reminders for insert
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));
drop policy if exists "reminders update" on public.reminders;
create policy "reminders update" on public.reminders for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and public.user_can_access_vehicle(vehicle_id));

-- ---------------------------------------------------------------------------
-- 4. search_path fixo nas funcoes restantes (Advisor function_search_path_mutable)
-- ---------------------------------------------------------------------------
alter function public.delete_current_user() set search_path = '';
alter function public.handle_new_user() set search_path = '';
alter function public.list_user_files() set search_path = '';
