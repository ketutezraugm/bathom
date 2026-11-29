import { createClient } from '@supabase/supabase-js';
import type { Hex } from 'viem';
import { supabaseJournalDb, type JournalDb } from './journal';

export interface HourReportRow {
  hour_start: string;
  terms_hash: string;
  from_block: number;
  to_block: number;
  blocks_in_band: number;
  blocks_total: number;
  owed_usd_micros: string;
  meter_uid: string;
  meter_version: string;
}

/** `payments` columns the runner owns; flow_id and the other journal columns are left alone on conflict. */
export interface PaymentStatusRow {
  hour_start: string;
  terms_hash: string;
  status: string;
  status_reason?: string;
  stage: string;
  updated: string;
}

export interface Db extends JournalDb {
  meterUid(hourStart: string): Promise<Hex | null>;
  upsertHourReport(row: HourReportRow): Promise<void>;
  recordPayment(row: PaymentStatusRow): Promise<void>;
  writeHeartbeat(h: { block: bigint; status: string }): Promise<void>;
}

export function createDb(
  env: { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string },
  version: string,
): Db {
  const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const check = (what: string, error: { message: string } | null) => {
    if (error) throw new Error(`${what}: ${error.message}`, { cause: error });
  };
  return {
    ...supabaseJournalDb(sb),
    async meterUid(hourStart) {
      const { data, error } = await sb
        .from('hour_reports')
        .select('meter_uid')
        .eq('hour_start', hourStart)
        .maybeSingle();
      check('hour_reports read', error);
      return (data?.meter_uid as Hex | null | undefined) ?? null;
    },
    async upsertHourReport(row) {
      check('hour_reports upsert', (await sb.from('hour_reports').upsert(row)).error);
    },
    async recordPayment(row) {
      const { error } = await sb
        .from('payments')
        .upsert(row, { onConflict: 'terms_hash,hour_start' });
      check('payments upsert', error);
    },
    async writeHeartbeat(h) {
      const row = {
        agent: 'pay-agent',
        ts: new Date().toISOString(),
        block: Number(h.block),
        status: h.status,
        version,
      };
      check('heartbeats upsert', (await sb.from('heartbeats').upsert(row)).error);
    },
  };
}
