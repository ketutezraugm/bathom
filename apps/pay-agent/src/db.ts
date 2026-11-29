import { createClient } from '@supabase/supabase-js';
import type { Hex } from 'viem';
import { supabaseJournalDb, type JournalDb, type PaymentRow } from './journal';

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
  hsp_tx_hash?: string;
  link_uid?: string;
  updated: string;
}

export interface PaymentLinkRow {
  payment_request_id?: string | null;
  hsp_tx_hash?: string | null;
  link_uid?: string | null;
}

const IN_FLIGHT = ['ordered', 'prepared', 'finalized', 'submitted'];

/** Whether an earlier hour's row can still settle and so counts against the day cap. */
export const countsTowardDay = (r: { status?: string | null; stage?: string | null }) =>
  r.status !== 'payment-failed' &&
  (['payment-safe', 'payment-timeout', 'approved_by_owner'].includes(r.status ?? '') ||
    IN_FLIGHT.includes(r.stage ?? ''));

export interface Db extends JournalDb {
  meterUid(hourStart: string): Promise<Hex | null>;
  upsertHourReport(row: HourReportRow): Promise<void>;
  recordPayment(row: PaymentStatusRow): Promise<void>;
  readLink(termsHash: string, hourStart: string): Promise<PaymentLinkRow | null>;
  /** The newest client mandate row, shaped for ClientMandateSchema; null when none exists. */
  clientMandate(): Promise<unknown>;
  /** USD micros paid or still able to settle in the UTC day of `hourStart`, not counting that hour itself. */
  paidToday(hourStart: string): Promise<bigint>;
  /** Owed micros the owner approved for this hour over the caps; 0n when none. */
  approvedMicros(termsHash: string, hourStart: string): Promise<bigint>;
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
    async readLink(termsHash, hourStart) {
      const { data, error } = await sb
        .from('payments')
        .select('payment_request_id,hsp_tx_hash,link_uid')
        .eq('terms_hash', termsHash)
        .eq('hour_start', hourStart)
        .maybeSingle();
      check('payments read', error);
      return data;
    },
    async clientMandate() {
      const { data, error } = await sb
        .from('client_mandate')
        .select(
          'id,owner,max_usd_per_hour,max_usd_per_day,payee_allowlist,pinned_terms_hash,owner_sig,valid_until',
        )
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      check('client_mandate read', error);
      // PostgREST sends bigint ids as numbers and timestamptz with an offset; the schema wants Z strings.
      return (
        data && {
          ...data,
          id: String(data.id),
          valid_until: new Date(data.valid_until).toISOString(),
        }
      );
    },
    async paidToday(hourStart) {
      const day = hourStart.slice(0, 10);
      const paid = await sb
        .from('payments')
        .select('hour_start,status,stage')
        .gte('hour_start', `${day}T00:00:00Z`)
        .lt('hour_start', `${day}T23:59:59.999Z`)
        .neq('hour_start', hourStart);
      check('payments read', paid.error);
      const hours = [
        ...new Set((paid.data ?? []).filter(countsTowardDay).map((r) => r.hour_start as string)),
      ];
      if (hours.length === 0) return 0n;
      const owed = await sb.from('hour_reports').select('owed_usd_micros').in('hour_start', hours);
      check('hour_reports read', owed.error);
      return (owed.data ?? []).reduce((sum, r) => sum + BigInt(r.owed_usd_micros), 0n);
    },
    async approvedMicros(termsHash, hourStart) {
      const { data, error } = await sb
        .from('cap_approvals')
        .select('owed_usd_micros')
        .eq('terms_hash', termsHash)
        .eq('hour_start', hourStart)
        .maybeSingle();
      check('cap_approvals read', error);
      return data ? BigInt(data.owed_usd_micros) : 0n;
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

/** Client mode: keeps rows for the life of the process; the EAS attestation and the journal file are the record. */
export function createMemoryDb(): Db {
  const reports = new Map<string, HourReportRow>();
  const payments = new Map<string, PaymentStatusRow & PaymentRow>();
  return {
    async upsertPayment(row) {
      payments.set(row.hour_start, { ...payments.get(row.hour_start), ...row } as never);
    },
    async readPayment(_terms, hourStart) {
      return payments.get(hourStart);
    },
    async pendingPayments() {
      return [];
    },
    async approvedMicros() {
      return 0n; // client mode has no owner approvals
    },
    async meterUid(hourStart) {
      return (reports.get(hourStart)?.meter_uid as Hex | undefined) ?? null;
    },
    async upsertHourReport(row) {
      reports.set(row.hour_start, row);
    },
    async recordPayment(row) {
      payments.set(row.hour_start, { ...payments.get(row.hour_start), ...row } as never);
    },
    async readLink(_terms, hourStart) {
      return payments.get(hourStart) ?? null;
    },
    async clientMandate() {
      return null; // no mandate means a payable hour pauses; HSP payment needs its own mandate row (D11)
    },
    async paidToday() {
      return 0n;
    },
    async writeHeartbeat() {},
  };
}
