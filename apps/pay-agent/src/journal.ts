import { readFile, rename, writeFile } from 'node:fs/promises';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { HspStage, Journal, JournalRec } from './hsp/types';

/** `payments` columns the journal owns; upserts leave hsp_tx_hash, link_uid and source alone. */
export interface PaymentRow {
  hour_start: string;
  terms_hash: string;
  status: string; // last HSP status, or the stage before the first poll
  stage: HspStage;
  flow_id?: string;
  payment_request_id?: string;
  updated: string;
}

export interface JournalDb {
  upsertPayment(row: PaymentRow): Promise<void>;
  readPayment(termsHash: string, hourStart: string): Promise<PaymentRow | null | undefined>;
  /** Rows of this terms hash whose status is not terminal. */
  pendingPayments(termsHash: string): Promise<PaymentRow[]>;
}

const TERMINAL = ['payment-safe', 'payment-failed', 'skipped_zero', 'paused_for_owner', 'done'];
const STAGES = ['ordered', 'prepared', 'finalized', 'submitted'] as const;

const recSchema = z.object({
  hourStart: z.string(),
  stage: z.enum(STAGES),
  flowId: z.string().optional(),
  paymentRequestId: z.string().optional(),
  lastStatus: z.string().optional(),
  updated: z.string(),
});
const fileSchema = z.record(z.string(), recSchema);

const ms = (iso: string) => Date.parse(iso);
const isOpen = (r: JournalRec) => !TERMINAL.includes(r.lastStatus ?? r.stage);
const newer = (a: JournalRec | undefined, b: JournalRec | undefined) =>
  a && b ? (ms(b.updated) > ms(a.updated) ? b : a) : (a ?? b);

const toRow = (termsHash: string, r: JournalRec): PaymentRow => ({
  hour_start: r.hourStart,
  terms_hash: termsHash,
  status: r.lastStatus ?? r.stage,
  stage: r.stage,
  flow_id: r.flowId,
  payment_request_id: r.paymentRequestId,
  updated: r.updated,
});
const fromRow = (r: PaymentRow): JournalRec => ({
  hourStart: new Date(r.hour_start).toISOString(),
  stage: r.stage,
  flowId: r.flow_id ?? undefined,
  paymentRequestId: r.payment_request_id ?? undefined,
  lastStatus: r.status === r.stage ? undefined : r.status,
  updated: new Date(r.updated).toISOString(),
});

/**
 * Write-ahead journal for one terms hash (a payment row is unique per terms hash and hour).
 * Every write lands in journal.json (temp file + rename) and then the `payments` row; either failing throws,
 * so the HSP call it guards never runs. `read` takes whichever copy has the later `updated`, the file on a tie.
 */
export function createJournal(
  db: JournalDb,
  termsHash: string,
  file = 'journal.json',
): Journal & { resumePending(): Promise<JournalRec[]> } {
  // A missing file is a fresh start; a corrupt one throws, since resetting could place a second order.
  const load = async () => {
    let text: string;
    try {
      text = await readFile(file, 'utf8');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
      throw e;
    }
    return fileSchema.parse(JSON.parse(text));
  };
  const fromDb = async (hourStart: string) => {
    const row = await db.readPayment(termsHash, hourStart);
    return row ? fromRow(row) : undefined;
  };

  return {
    async write(rec) {
      const all = { ...(await load()), [rec.hourStart]: rec };
      await writeFile(`${file}.tmp`, JSON.stringify(all, null, 2));
      await rename(`${file}.tmp`, file);
      await db.upsertPayment(toRow(termsHash, rec));
    },
    async read(hourStart) {
      return newer((await load())[hourStart], await fromDb(hourStart)) ?? null;
    },
    async resumePending() {
      const byHour = new Map<number, JournalRec>();
      const local = Object.values(await load());
      const remote = (await db.pendingPayments(termsHash)).map(fromRow);
      for (const r of [...remote, ...local]) {
        const key = ms(r.hourStart);
        byHour.set(key, newer(byHour.get(key), r) ?? r);
      }
      return [...byHour.values()].filter(isOpen);
    },
  };
}

export function supabaseJournalDb(client: SupabaseClient): JournalDb {
  const rows = (termsHash: string) => client.from('payments').select().eq('terms_hash', termsHash);
  return {
    async upsertPayment(row) {
      const { error } = await client
        .from('payments')
        .upsert(row, { onConflict: 'terms_hash,hour_start' });
      if (error) throw new Error(`payments upsert: ${error.message}`, { cause: error });
    },
    async readPayment(termsHash, hourStart) {
      const { data, error } = await rows(termsHash).eq('hour_start', hourStart).maybeSingle();
      if (error) throw new Error(`payments read: ${error.message}`, { cause: error });
      return data as PaymentRow | null;
    },
    async pendingPayments(termsHash) {
      const { data, error } = await rows(termsHash)
        .in('stage', [...STAGES])
        .not('status', 'in', `(${TERMINAL.join(',')})`);
      if (error) throw new Error(`payments pending: ${error.message}`, { cause: error });
      return data as PaymentRow[];
    },
  };
}
