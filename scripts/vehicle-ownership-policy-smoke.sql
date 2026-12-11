-- Run only in the disposable Supabase CI service. Never run on the hosted project.
-- This asserts the installed policy contract and successful legitimate operations.
begin;

do $checks$
begin
  if exists (
    select 1
    from (values
      ('maintenance_record_items', 'record items insert', array['i.vehicle_id = r.vehicle_id','r.user_id =','i.user_id =','user_can_access_vehicle']),
      ('attachments', 'attachments insert', array['r.vehicle_id = attachments.vehicle_id','d.vehicle_id = attachments.vehicle_id','r.user_id =','d.user_id =','user_can_access_vehicle']),
      ('activity_logs', 'activity insert', array['vehicle_id IS NULL','user_can_access_vehicle']),
      ('maintenance_interval_history', 'interval history insert own', array['i.user_id =','i.id = maintenance_interval_history.item_id','user_can_access_vehicle']),
      ('support_tickets', 'support insert own', array['status = ''Novo''','admin_note IS NULL'])
    ) as expected(table_name, policy_name, fragments)
    where not exists (
      select 1
      from pg_policies installed
      where installed.schemaname = 'public'
        and installed.tablename = expected.table_name
        and installed.policyname = expected.policy_name
        and installed.cmd = 'INSERT'
        and installed.roles = array['authenticated'::name]
        and not exists (
          select 1 from unnest(expected.fragments) as f(fragment)
          where strpos(coalesce(installed.with_check, ''), f.fragment) = 0
        )
    )
  ) then
    raise exception 'Expected authenticated write-policy contract was not installed';
  end if;
end
$checks$;

-- Two disposable accounts: a garage owner and a legitimate shared-garage editor.
insert into auth.users (id, email, raw_user_meta_data)
values
  ('c0000000-0000-4000-8000-000000000001','garage-owner@example.com','{"name":"CI Owner"}'),
  ('c0000000-0000-4000-8000-000000000002','garage-editor@example.com','{"name":"CI Editor"}');

insert into public.vehicles (id, user_id, brand, model, year_model)
values
  ('c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000001','CI','Fixture',2024);

insert into public.vehicle_members (vehicle_id, user_id, role)
values
  ('c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000002','editor');

select set_config('request.jwt.claims',
  '{"sub":"c0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

insert into public.maintenance_records (id, vehicle_id, user_id, service_date, mileage)
values
  ('c0000000-0000-4000-8000-000000000004','c0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000002','2026-01-01',1);

insert into public.vehicle_maintenance_items (id, vehicle_id, user_id, name, category)
values
  ('c0000000-0000-4000-8000-000000000005','c0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000002','CI Fixture','outros');

insert into public.maintenance_record_items (record_id, maintenance_item_id)
values ('c0000000-0000-4000-8000-000000000004','c0000000-0000-4000-8000-000000000005');

insert into public.vehicle_documents (id, vehicle_id, user_id, name, category)
values
  ('c0000000-0000-4000-8000-000000000006','c0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000002','CI Document','outros');

insert into public.attachments (vehicle_id, user_id, record_id, document_id, file_url, file_name)
values
  ('c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000004','c0000000-0000-4000-8000-000000000006','fixture-only','ci.png'),
  ('c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000004',null,'fixture-only','ci-record.png'),
  ('c0000000-0000-4000-8000-000000000003','c0000000-0000-4000-8000-000000000002',
   null,null,'fixture-only','ci-vehicle.png');

insert into public.activity_logs (user_id, vehicle_id, action)
values
  ('c0000000-0000-4000-8000-000000000002','c0000000-0000-4000-8000-000000000003','ci_fixture'),
  ('c0000000-0000-4000-8000-000000000002',null,'ci_account_fixture');

insert into public.maintenance_interval_history (item_id, user_id, new_interval_km)
values ('c0000000-0000-4000-8000-000000000005','c0000000-0000-4000-8000-000000000002',5000);

insert into public.support_tickets (user_id, name, email, category, subject, message)
values ('c0000000-0000-4000-8000-000000000002','CI Editor','garage-editor@example.com','Outro','CI Policy Fixture','Fixture only');

do $positive$
begin
  if not exists (
    select 1 from public.support_tickets
    where subject = 'CI Policy Fixture' and status = 'Novo' and admin_note is null
  ) then
    raise exception 'Support creation did not preserve the intended defaults';
  end if;
end
$positive$;

rollback;
select 'Vehicle ownership policy contract and legitimate shared-garage writes: PASS';
