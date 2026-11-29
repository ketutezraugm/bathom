-- Writes come only from the service role, which bypasses RLS, so no write policies exist.
alter table block_samples   enable row level security;
alter table hourly_rollup   enable row level security;
alter table actions         enable row level security;
alter table hour_reports    enable row level security;
alter table payments        enable row level security;
alter table proposals       enable row level security;
alter table strategy_params enable row level security;
alter table client_mandate  enable row level security;
alter table heartbeats      enable row level security;
alter table chat_log        enable row level security;
alter table terms_history   enable row level security;

create policy public_read_hourly_rollup on hourly_rollup for select to anon, authenticated using (true);
create policy public_read_actions       on actions       for select to anon, authenticated using (true);
create policy public_read_hour_reports  on hour_reports  for select to anon, authenticated using (true);
create policy public_read_client_mandate on client_mandate for select to anon, authenticated using (true);
create policy public_read_heartbeats    on heartbeats    for select to anon, authenticated using (true);
create policy public_read_terms_history on terms_history for select to anon, authenticated using (true);

-- The view runs as its owner (security_invoker off) so anon reads the safe columns
-- without any policy on payments, which keeps flow_id and payment_request_id unreachable.
alter view payments_public set (security_invoker = false);
-- The view is auto-updatable and runs as its owner, so a write grant would bypass RLS on payments: select only.
revoke all on payments_public from anon, authenticated;
grant select on payments_public to anon, authenticated;
