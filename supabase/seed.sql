-- Demo data per ARCHITECTURE section 16. Every row is source = 'seed'. Addresses and hashes are placeholders.

insert into hourly_rollup (hour_start, blocks_total, blocks_in_band, avg_depth_usd, pool_price_open, pool_price_close, source)
select h, 1800,
       case when i = 40 then 0 else 1800 - (i * 37) % 260 end,
       case when i = 40 then 0 else 150 + (i % 5) end,
       90000 + 120 * sin(i / 3.0),
       90000 + 120 * sin((i + 1) / 3.0),
       'seed'
from generate_series(0, 47) i, lateral (select timestamptz '2026-11-27 00:00+00' + i * interval '1 hour' as h) t;

insert into terms_history (terms_hash, json, signature, first_seen, source)
values (
  '0x' || md5('seed-terms') || md5('seed-terms-2'),
  '{"version":1,"merchant_name":"Bathom","chain_id":177,"band_bps":200,"l_min_usd_micros":100000000,"price_usd_micros_per_hour":1000000,"reference":"pool-twap-1800s","meter_version":"1.0.0"}',
  '0x' || repeat('00', 65), timestamptz '2026-11-26 12:00+00', 'seed');

insert into hour_reports (hour_start, terms_hash, from_block, to_block, blocks_in_band, blocks_total, owed_usd_micros, meter_uid, meter_version, source)
select hour_start, (select terms_hash from terms_history), 1000000 + i * 1800, 1000000 + i * 1800 + blocks_total - 1,
       blocks_in_band, blocks_total, (1000000::bigint * blocks_in_band / blocks_total),
       '0x' || md5('uid' || i) || md5('uid2' || i), '1.0.0', 'seed'
from (select row_number() over (order by hour_start) - 1 as i, * from hourly_rollup where source = 'seed' and hour_start >= '2026-11-28 00:00+00') r;

insert into payments (hour_start, terms_hash, status, hsp_tx_hash, link_uid, status_reason, stage, updated, source)
select hour_start, terms_hash,
       case when owed_usd_micros = 0 then 'skipped_zero' else 'payment-safe' end,
       case when owed_usd_micros = 0 then null else '0x' || md5('tx' || hour_start) || md5('tx2' || hour_start) end,
       meter_uid,
       case when owed_usd_micros = 0 then 'zero blocks in band' end,
       'DONE', hour_start + interval '10 minutes', 'seed'
from hour_reports where source = 'seed';

insert into actions (ts, block, kind, reason, reason_hash, tx_hash, params, status, source)
select timestamptz '2026-11-27 00:00+00' + i * interval '2 hours 20 minutes', 900000 + i * 4200, k,
       case k
         when 'recentre' then 'Price moved within 25% of the band edge; recentred to the pool tick.'
         when 'swap'     then 'Pool price differed from the reference by 80 bps or more; swapped $40 toward the reference.'
         when 'revert'   then 'Proposed band was wider than the mandate allows; the vault rejected it with BandTooWide.'
         when 'trip'     then 'Reference feed stale; stopped quoting until it recovered.'
         else                 'Owner paused the vault.'
       end,
       '0x' || md5('reason' || i) || md5('reason2' || i),
       case when k = 'revert' then null else '0x' || md5('act' || i) || md5('act2' || i) end,
       case k when 'swap' then '{"usd":40}'::jsonb when 'recentre' then '{"band_ticks":400}'::jsonb else '{}'::jsonb end,
       case k when 'revert' then 'reverted' when 'trip' then 'tripped' when 'pause' then 'paused' else 'confirmed' end,
       'seed'
from generate_series(0, 19) i, lateral (select (array['recentre','recentre','swap','recentre','swap','trip','recentre','revert','recentre','pause'])[i % 10 + 1] as k) t;

insert into client_mandate (owner, max_usd_per_hour, max_usd_per_day, payee_allowlist, pinned_terms_hash, owner_sig, valid_until, source)
select '0x0000000000000000000000000000000000000002', 2.00, 24.00, '["0x0000000000000000000000000000000000000001"]', terms_hash, '0x' || repeat('00', 65), timestamptz '2026-12-10 00:00+00', 'seed'
from terms_history;

insert into heartbeats (agent, ts, block, status, version, source) values
  ('mm-agent',  timestamptz '2026-11-29 00:00+00', 1086000, 'ok', '0.1.0', 'seed'),
  ('pay-agent', timestamptz '2026-11-29 00:00+00', 1086000, 'ok', '0.1.0', 'seed');
