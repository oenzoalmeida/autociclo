-- DISPOSABLE LOCAL DB ONLY (ac_local). Destructive tests (delete_current_user). Never run against production.
\set ON_ERROR_STOP off
\pset tuples_only on
reset role;
-- fixtures: 3 users (A, B, admin) via auth.users (triggers create profile/role)
insert into auth.users(id,email) values
 ('a0000000-0000-4000-8000-00000000000a','a@t.invalid'),
 ('b0000000-0000-4000-8000-00000000000b','b@t.invalid'),
 ('ad000000-0000-4000-8000-0000000000ad','admin@t.invalid');
update public.user_roles set role='admin', must_change_password=false where user_id='ad000000-0000-4000-8000-0000000000ad';
insert into public.vehicles(id,user_id,brand,model,year_model) values
 ('a1000000-0000-4000-8000-0000000000a1','a0000000-0000-4000-8000-00000000000a','MarcaA','ModA',2020),
 ('b1000000-0000-4000-8000-0000000000b1','b0000000-0000-4000-8000-00000000000b','MarcaB','ModB',2021);
insert into public.vehicle_members(vehicle_id,user_id,role) values
 ('a1000000-0000-4000-8000-0000000000a1','a0000000-0000-4000-8000-00000000000a','owner'),
 ('b1000000-0000-4000-8000-0000000000b1','b0000000-0000-4000-8000-00000000000b','owner');
insert into public.maintenance_records(id,vehicle_id,user_id,service_date,mileage,total_amount,note) values
 ('a2000000-0000-4000-8000-0000000000a2','a1000000-0000-4000-8000-0000000000a1','a0000000-0000-4000-8000-00000000000a','2026-11-01',1000,100,'A'),
 ('b2000000-0000-4000-8000-0000000000b2','b1000000-0000-4000-8000-0000000000b1','b0000000-0000-4000-8000-00000000000b','2026-11-01',2000,200,'B');
insert into storage.buckets(id,name) values ('vehicle-files','vehicle-files') on conflict do nothing;
insert into storage.objects(bucket_id,name,owner) values
 ('vehicle-files','A/file1','a0000000-0000-4000-8000-00000000000a'),
 ('vehicle-files','B/file1','b0000000-0000-4000-8000-00000000000b');

\echo '### T0 baseline counts as superuser'
select 'vehicles='||count(*) from public.vehicles;

\echo '### T1 isolation as A (authenticated)'
begin; set local role authenticated; select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-00000000000a',true);
select 'A sees vehicles: '||count(*)||' (expect 1)' from public.vehicles;
select 'A sees records: '||count(*)||' (expect 1)' from public.maintenance_records;
select 'A sees vehicle_members: '||count(*)||' (expect 1)' from public.vehicle_members;
select 'A sees user_roles: '||count(*)||' (expect 1, only own)' from public.user_roles;
select 'A sees profiles: '||count(*)||' (expect 1)' from public.profiles;
select 'is_admin(A)='||public.is_admin()||' (expect false)';
select 'can_access A-vehicle='||public.user_can_access_vehicle('a1000000-0000-4000-8000-0000000000a1')||' (expect true)';
select 'can_access B-vehicle='||public.user_can_access_vehicle('b1000000-0000-4000-8000-0000000000b1')||' (expect false)';
select 'list_user_files A: '||coalesce(string_agg(f,','),'-')||' (expect A/file1 only)' from public.list_user_files() f;
select 'must_change_password(A)='||public.must_change_password();
\echo '-- A tries to write into B vehicle (expect RLS error each):'
savepoint sp; insert into public.maintenance_records(vehicle_id,user_id,service_date,mileage,total_amount) values ('b1000000-0000-4000-8000-0000000000b1','a0000000-0000-4000-8000-00000000000a','2026-11-02',1,1);
rollback to savepoint sp;
savepoint sp; insert into public.maintenance_records(vehicle_id,user_id,service_date,mileage,total_amount) values ('b1000000-0000-4000-8000-0000000000b1','b0000000-0000-4000-8000-00000000000b','2026-11-02',1,1);
rollback to savepoint sp;
savepoint sp; update public.vehicles set nickname='hack' where id='b1000000-0000-4000-8000-0000000000b1' returning id;
rollback to savepoint sp;
savepoint sp; delete from public.maintenance_records where id='b2000000-0000-4000-8000-0000000000b2' returning id;
rollback to savepoint sp;
savepoint sp; insert into public.vehicle_members(vehicle_id,user_id,role) values ('b1000000-0000-4000-8000-0000000000b1','a0000000-0000-4000-8000-00000000000a','owner');
rollback to savepoint sp;
savepoint sp; update public.user_roles set role='admin' where user_id='a0000000-0000-4000-8000-00000000000a';
rollback to savepoint sp;
-- direct execute of trigger-only definer functions must be denied
savepoint sp; select public.handle_new_user();
rollback to savepoint sp;
savepoint sp; select public.clear_must_change_on_password_change();
rollback to savepoint sp;
rollback;

\echo '### T2 admin'
begin; set local role authenticated; select set_config('request.jwt.claim.sub','ad000000-0000-4000-8000-0000000000ad',true);
select 'is_admin(admin)='||public.is_admin()||' (expect true)';
select 'admin sees user_roles: '||count(*)||' (expect 3)' from public.user_roles;
select 'admin sees vehicle_members: '||count(*)||' (expect 2)' from public.vehicle_members;
select 'admin sees vehicles: '||count(*)||' (observed; admin read policy)' from public.vehicles;
rollback;

\echo '### T3 anon (current role public policies)'
begin; set local role anon; select set_config('request.jwt.claim.sub','',true);
select count(*) from public.vehicles;
savepoint sp; select count(*) from public.user_roles;
rollback to savepoint sp;
savepoint sp; select count(*) from public.vehicle_members;
rollback to savepoint sp;
savepoint sp; select count(*) from public.maintenance_record_items;
rollback to savepoint sp;
savepoint sp; select public.is_admin();
rollback to savepoint sp;
savepoint sp; select public.user_can_access_vehicle('a1000000-0000-4000-8000-0000000000a1');
rollback to savepoint sp;
savepoint sp; select * from public.list_user_files();
rollback to savepoint sp;
savepoint sp; select public.delete_current_user();
rollback to savepoint sp;
rollback;

\echo '### T4 destructive: delete_current_user as A deletes only A'
begin; set local role authenticated; select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-00000000000a',true);
select public.delete_current_user();
reset role;
select 'users left='||count(*)||' (expect 2: B + admin)' from auth.users where email like '%@t.invalid';
select 'B vehicle intact='||count(*)||' (expect 1)' from public.vehicles where id='b1000000-0000-4000-8000-0000000000b1';
select 'A vehicles cascaded='||count(*)||' (expect 0)' from public.vehicles where id='a1000000-0000-4000-8000-0000000000a1';
rollback;
