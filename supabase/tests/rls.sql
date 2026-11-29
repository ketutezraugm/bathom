-- Run with: psql -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql (connects as a superuser, then switches to anon).
set role anon;

do $$
begin
  begin
    insert into heartbeats (agent, ts, block, status, version) values ('x', now(), 1, 'ok', '0');
    raise exception 'FAIL anon insert into heartbeats succeeded';
  exception when insufficient_privilege then
    raise notice 'PASS anon insert into public table is denied';
  end;
end $$;

do $$
begin
  if (select count(*) from proposals) <> 0 then raise exception 'FAIL anon reads proposals'; end if;
  raise notice 'PASS anon select on proposals returns 0 rows';
end $$;

do $$
begin
  if (select count(*) from payments) <> 0 then raise exception 'FAIL anon reads payments'; end if;
  raise notice 'PASS anon select on payments returns 0 rows';
end $$;

do $$
begin
  if (select count(*) from payments_public) = 0 then raise exception 'FAIL payments_public is empty'; end if;
  raise notice 'PASS anon select on payments_public works';
end $$;

do $$
begin
  if (select count(*) from hourly_rollup) <> 48 then raise exception 'FAIL anon cannot read hourly_rollup'; end if;
  raise notice 'PASS anon select on hourly_rollup works';
end $$;

do $$
begin
  begin
    update payments_public set status = 'payment-safe';
    raise exception 'FAIL anon write through payments_public succeeded';
  exception when insufficient_privilege then
    raise notice 'PASS anon write through payments_public is denied';
  end;
end $$;
