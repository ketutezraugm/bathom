-- One-time owner approval to pay an over-cap hour. Service role only: RLS on, no policies.
create table cap_approvals (
  hour_start      timestamptz not null,
  terms_hash      text not null,
  owed_usd_micros bigint not null,
  approver        text not null,
  created         timestamptz not null default now(),
  primary key (hour_start, terms_hash)
);

alter table cap_approvals enable row level security;
