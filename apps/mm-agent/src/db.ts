import { StrategyParamsSchema, type StrategyParams } from '@bathom/shared';
import { createClient } from '@supabase/supabase-js';

export type ActionRow = {
  id: number;
  ts: string;
  block: number;
  kind: 'recentre' | 'swap' | 'revert';
  reason: string;
  reason_hash: string;
  tx_hash: string | null;
  params: Record<string, unknown>;
  /** pending (tx may be in flight) | ok | reverted | dropped */
  status: string;
};

export interface Db {
  writeHeartbeat(h: { block: bigint; status: string }): Promise<void>;
  writeAction(a: Omit<ActionRow, 'id'>): Promise<number>;
  updateAction(
    id: number,
    patch: Partial<Pick<ActionRow, 'kind' | 'reason' | 'tx_hash' | 'status'>>,
  ): Promise<void>;
  pendingAction(): Promise<ActionRow | null>;
  latestParams(): Promise<StrategyParams | null>;
}

export function createDb(
  env: { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string },
  version: string,
): Db {
  const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  const ok = <T>(r: { data: T; error: { message: string } | null }): T => {
    if (r.error) throw new Error(`supabase: ${r.error.message}`);
    return r.data;
  };
  return {
    async writeHeartbeat(h) {
      ok(
        await sb.from('heartbeats').upsert({
          agent: 'mm-agent',
          ts: new Date().toISOString(),
          block: Number(h.block),
          status: h.status,
          version,
        }),
      );
    },
    async writeAction(a) {
      const row = ok(await sb.from('actions').insert(a).select('id').single());
      if (!row) throw new Error('supabase: insert returned no row');
      return row.id;
    },
    async updateAction(id, patch) {
      ok(await sb.from('actions').update(patch).eq('id', id));
    },
    async pendingAction() {
      const rows = ok(
        await sb
          .from('actions')
          .select()
          .eq('status', 'pending')
          .order('id', { ascending: false })
          .limit(1),
      );
      return (rows?.[0] as ActionRow | undefined) ?? null;
    },
    async latestParams() {
      const rows = ok(
        await sb
          .from('strategy_params')
          .select(
            'band_width_ticks, max_notional_usd, recentre_threshold_bps, swap_cap_usd, arb_threshold_bps',
          )
          .order('id', { ascending: false })
          .limit(1),
      );
      return rows?.[0] ? StrategyParamsSchema.parse(rows[0]) : null;
    },
  };
}
