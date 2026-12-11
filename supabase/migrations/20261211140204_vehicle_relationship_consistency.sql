-- Reconciled from draft #90 against the current policies in 00010_security_v4.
-- Changes INSERT checks only; no changes to existing rows or shared-garage access.
begin;

alter policy "record items insert" on public.maintenance_record_items
  to authenticated
  with check (
    exists (
      select 1
      from public.maintenance_records r
      join public.vehicle_maintenance_items i on i.vehicle_id = r.vehicle_id
      where r.id = maintenance_record_items.record_id
        and i.id = maintenance_record_items.maintenance_item_id
        and r.user_id = (select auth.uid())
        and i.user_id = (select auth.uid())
        and public.user_can_access_vehicle(r.vehicle_id)
    )
  );

alter policy "attachments insert" on public.attachments
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and public.user_can_access_vehicle(vehicle_id)
    and (
      record_id is null
      or exists (
        select 1 from public.maintenance_records r
        where r.id = attachments.record_id
          and r.user_id = (select auth.uid())
          and r.vehicle_id = attachments.vehicle_id
      )
    )
    and (
      document_id is null
      or exists (
        select 1 from public.vehicle_documents d
        where d.id = attachments.document_id
          and d.user_id = (select auth.uid())
          and d.vehicle_id = attachments.vehicle_id
      )
    )
  );

alter policy "activity insert" on public.activity_logs
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (vehicle_id is null or public.user_can_access_vehicle(vehicle_id))
  );

alter policy "interval history insert own" on public.maintenance_interval_history
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.vehicle_maintenance_items i
      where i.id = maintenance_interval_history.item_id
        and i.user_id = (select auth.uid())
        and public.user_can_access_vehicle(i.vehicle_id)
    )
  );

alter policy "support insert own" on public.support_tickets
  to authenticated
  with check ((select auth.uid()) = user_id and status = 'Novo' and admin_note is null);

commit;
