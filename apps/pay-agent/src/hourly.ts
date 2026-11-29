import type { HourResult } from '@bathom/meter';
import type { Terms } from '@bathom/shared';
import type { Hex, WalletClient } from 'viem';
import type { Config } from './config';
import type { Db } from './db';
import type { Journal } from './hsp/types';
import * as attest from './stages/attest';
import * as hsp from './stages/hsp';
import * as mandate from './stages/mandate';
import * as meter from './stages/meter';
import * as paylink from './stages/paylink';
import * as terms from './stages/terms';
import * as zero from './stages/zero';

export type StageName =
  'terms' | 'meter' | 'attest' | 'zero' | 'mandate' | 'hsp' | 'paylink' | 'done';

/** Everything one hour's run carries. Stages fill the optional fields as they go via `patch`. */
export interface HourCtx {
  hourStart: Date;
  fromBlock?: bigint;
  toBlock?: bigint;
  terms?: Terms;
  termsHash?: Hex;
  result?: HourResult;
  meterUid?: Hex;
  /** Final status of the hour; the runner records it in `payments` when set. */
  status?: string;
  statusReason?: string;
  deps: {
    db: Db;
    config: Config;
    wallet: WalletClient;
    /** Where `createJournal(db, termsHash, journalFile)` keeps its file. */
    journalFile: string;
    journal?: Journal;
    now: () => Date;
  };
}

export interface Stage {
  run(ctx: HourCtx): Promise<{ next: StageName; patch?: Partial<HourCtx> }>;
}
type Table = Record<Exclude<StageName, 'done'>, Stage>;

export const STAGES: Table = { terms, meter, attest, zero, mandate, hsp, paylink };

/**
 * Runs one hour from `terms` until a stage says `done`. A throwing stage stops the hour and comes back
 * as `error` (with hour and stage); nothing is marked done, so the caller retries the whole hour.
 */
export async function runHour(
  start: HourCtx,
  stages: Table = STAGES,
): Promise<{ ctx: HourCtx; error?: Error }> {
  let ctx = start;
  let name: StageName = 'terms';
  while (name !== 'done') {
    try {
      const r = await stages[name].run(ctx);
      ctx = { ...ctx, ...r.patch };
      name = r.next;
    } catch (cause) {
      const msg = `hour ${ctx.hourStart.toISOString()} stage ${name}: ${(cause as Error).message}`;
      return { ctx, error: new Error(msg, { cause }) };
    }
  }
  if (ctx.status) {
    await ctx.deps.db.recordPayment({
      hour_start: ctx.hourStart.toISOString(),
      terms_hash: ctx.termsHash ?? ctx.deps.config.PINNED_TERMS_HASH,
      status: ctx.status,
      status_reason: ctx.statusReason,
      stage: 'done',
      updated: ctx.deps.now().toISOString(),
    });
  }
  return { ctx };
}
