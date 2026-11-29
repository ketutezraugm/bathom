-- Data model: ARCHITECTURE section 10. `source` separates seed rows from live ones.

create table block_samples (
  block      bigint primary key,
  ts         timestamptz not null,
  pool_tick  int not null,
  ref_tick   int not null,
  aproprice  numeric not null,
  in_band    boolean not null,
  depth_usd  numeric not null,
  rolled     boolean not null default false,
  source     text not null default 'live'
);

create table hourly_rollup (
  hour_start       timestamptz primary key,
  blocks_total     int not null,
  blocks_in_band   int not null,
  avg_depth_usd    numeric not null,
  pool_price_open  numeric not null,
  pool_price_close numeric not null,
  source           text not null default 'live'
);

create table actions (
  id          bigint generated always as identity primary key,
  ts          timestamptz not null,
  block       bigint not null,
  kind        text not null check (kind in ('recentre', 'swap', 'trip', 'pause', 'revert')),
  reason      text not null,
  reason_hash text not null,
  tx_hash     text,
  params      jsonb not null default '{}',
  status      text not null,
  source      text not null default 'live'
);

create table hour_reports (
  hour_start      timestamptz primary key,
  terms_hash      text not null,
  from_block      bigint not null,
  to_block        bigint not null,
  blocks_in_band  int not null,
  blocks_total    int not null,
  owed_usd_micros bigint not null,
  meter_uid       text,
  meter_version   text not null,
  source          text not null default 'live'
);

-- status and stage are HSP and journal states that are still open in the architecture, so no enum.
create table payments (
  id                 bigint generated always as identity primary key,
  hour_start         timestamptz not null,
  terms_hash         text not null,
  status             text not null,
  flow_id            text,
  payment_request_id text,
  hsp_tx_hash        text,
  link_uid           text,
  status_reason      text,
  stage              text not null,
  updated            timestamptz not null default now(),
  source             text not null default 'live',
  unique (terms_hash, hour_start)
);

create table proposals (
  id          bigint generated always as identity primary key,
  ts          timestamptz not null default now(),
  param       text not null,
  current     text not null,
  proposed    text not null,
  clamped     boolean not null default false,
  kind        text not null check (kind in ('strategy', 'mandate')),
  status      text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'expired')),
  chat_msg_id bigint,
  source      text not null default 'live'
);

create table strategy_params (
  id                     bigint generated always as identity primary key,
  ts                     timestamptz not null default now(),
  band_width_ticks       int not null,
  max_notional_usd       numeric not null,
  recentre_threshold_bps int not null,
  swap_cap_usd           numeric not null,
  arb_threshold_bps      int not null,
  source_proposal        bigint references proposals (id),
  source                 text not null default 'live'
);

create table client_mandate (
  id               bigint generated always as identity primary key,
  owner            text not null, -- client owner wallet; owner_sig must recover to it
  max_usd_per_hour numeric not null,
  max_usd_per_day  numeric not null,
  payee_allowlist  jsonb not null,
  pinned_terms_hash text not null,
  owner_sig        text not null,
  valid_until      timestamptz not null,
  source           text not null default 'live'
);

create table heartbeats (
  agent   text primary key,
  ts      timestamptz not null,
  block   bigint not null,
  status  text not null,
  version text not null,
  source  text not null default 'live'
);

create table chat_log (
  id         bigint generated always as identity primary key,
  ts         timestamptz not null default now(),
  session    text not null,
  role       text not null check (role in ('user', 'assistant', 'tool')),
  content    text not null,
  tool_calls jsonb,
  tokens_in  int,
  tokens_out int,
  latency_ms int,
  source     text not null default 'live'
);

create table terms_history (
  terms_hash text primary key,
  json       jsonb not null,
  signature  text not null,
  first_seen timestamptz not null default now(),
  source     text not null default 'live'
);

create view payments_public as
  select id, hour_start, terms_hash, status, hsp_tx_hash, link_uid, status_reason, stage, updated, source
  from payments;
