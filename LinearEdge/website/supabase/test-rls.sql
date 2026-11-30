-- Local test of schema.sql + seed-prices.sql with a minimal stand-in for Supabase auth.
-- Run: psql -v ON_ERROR_STOP=1 -f test-stub.sql -f schema.sql -f seed-prices.sql -f test-rls.sql
\set QUIET on
-- users: admin, approved partner (dealer), pending partner
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-0000000000a1','admin@le.test','{"company":"Linear Edge"}'),
 ('00000000-0000-0000-0000-0000000000b1','partner@le.test','{"company":"Partner AE","vat":"123","partner_type":"contractor"}'),
 ('00000000-0000-0000-0000-0000000000c1','pending@le.test','{"company":"Pending OE"}');
update public.profiles set is_admin = true, status = 'approved', tier = 'dealer' where email = 'admin@le.test';
update public.profiles set status = 'approved', tier = 'pro' where email = 'partner@le.test';
\echo '1 profiles created by trigger (expect 3):'
select count(*) from public.profiles;

set role authenticated;
-- as the approved partner
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b1', false);
\echo '2 partner sees only own profile (expect 1):'
select count(*) from public.profiles;
\echo '3 partner cannot self-promote (status/tier/admin unchanged: approved|pro|f):'
update public.profiles set status='approved', tier='dealer', is_admin=true where id = auth.uid();
select status||'|'||tier||'|'||is_admin from public.profiles where id = auth.uid();
\echo '4 partner sees only own tier prices (expect only pro rows, >0):'
select count(*) filter (where tier='pro') as pro, count(*) filter (where tier<>'pro') as other from public.prices;
\echo '5 tampered order: fake price 0.01, total 1, status done → server recomputes'
insert into public.requests (kind, items, total, status) values ('order', '[{"code":"LE-ST65","name":"x","finish":"y","meters":30,"price":0.01}]', 1, 'done');
select status, total, (items->0->>'price')::numeric as unit, (select price from public.prices where code='LE-ST65' and tier='pro') as real_pro_price from public.requests;
\echo '6 partner cannot change a request status (expect 0 rows updated → still new):'
update public.requests set status='confirmed';
select status from public.requests;
\echo '7 partner cannot write prices (expect error caught):'
do $$ begin begin insert into public.prices values ('LE-ST65','pro',0.01); raise notice 'FAIL: insert allowed'; exception when others then raise notice 'OK: blocked (%)', sqlerrm; end; end $$;

-- as the pending partner
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000c1', false);
\echo '8 pending partner sees no prices (expect 0):'
select count(*) from public.prices;
\echo '9 pending partner cannot create requests (expect blocked):'
do $$ begin begin insert into public.requests (kind, items) values ('quote','[{"code":"LE-ST65","meters":3}]'); raise notice 'FAIL: insert allowed'; exception when others then raise notice 'OK: blocked (%)', sqlerrm; end; end $$;
\echo '10 pending partner cannot see others requests (expect 0):'
select count(*) from public.requests;

-- as admin
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1', false);
\echo '11 admin sees all profiles (3), all requests (1), can approve + set status:'
select count(*) from public.profiles;
update public.profiles set status='approved' where email='pending@le.test';
update public.requests set status='confirmed';
select (select count(*) from public.requests) as reqs, (select status from public.requests limit 1) as req_status, (select status from public.profiles where email='pending@le.test') as pending_now;
reset role;
