import { createClient } from '@supabase/supabase-js';
import { recoverMessageAddress, isAddressEqual, type Address } from 'viem';
import { z } from 'zod';
import { EnvSchema, address, hex } from '@bathom/shared';
import { approvalMessage } from './message';

const MAX_TTL_MS = 15 * 60_000;

export const ApproveBody = z.strictObject({
  hour_start: z.iso.datetime(),
  terms_hash: hex,
  owed_micros: z.string().regex(/^\d{1,18}$/),
  expires_at: z.iso.datetime(),
  signature: hex,
});
type Approval = Omit<z.infer<typeof ApproveBody>, 'signature'>;

export { approvalMessage };

export interface ApproveDeps {
  now(): Date;
  /** Owner of the newest client mandate. */
  owner(): Promise<Address | null>;
  /** Owed micros of a held (paused_for_owner) hour for these terms; null when not held. */
  held(hourStart: string, termsHash: string): Promise<bigint | null>;
  approved(hourStart: string, termsHash: string): Promise<boolean>;
  /** Records the approval and resets the payment row; false when one already exists. */
  grant(a: Approval & { approver: Address }): Promise<boolean>;
}

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function handleApprove(raw: string, deps: ApproveDeps): Promise<Response> {
  const body = ApproveBody.safeParse(
    (() => {
      try {
        return JSON.parse(raw);
      } catch {
        return undefined;
      }
    })(),
  );
  if (!body.success) return fail('invalid body', 400);
  const { signature, ...a } = body.data;

  const left = Date.parse(a.expires_at) - deps.now().getTime();
  if (left <= 0 || left > MAX_TTL_MS) return fail('unauthorized', 401);
  const owner = await deps.owner();
  const signer = await recoverMessageAddress({ message: approvalMessage(a), signature }).catch(
    () => null,
  );
  if (!owner || !signer || !isAddressEqual(signer, owner)) return fail('unauthorized', 401);
  if (await deps.approved(a.hour_start, a.terms_hash)) return fail('unauthorized', 401);

  if ((await deps.held(a.hour_start, a.terms_hash)) !== BigInt(a.owed_micros))
    return fail('hour is not held for this amount', 409);
  if (!(await deps.grant({ ...a, approver: signer }))) return fail('unauthorized', 401);
  return Response.json({ approved: a.hour_start });
}

/** Service-role deps. Server-only. */
export function liveApproveDeps(): ApproveDeps {
  const env = EnvSchema.pick({ SUPABASE_URL: true, SUPABASE_SERVICE_ROLE_KEY: true }).parse(
    process.env,
  );
  const sb = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const ok = <T>(what: string, r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(`${what}: ${r.error.message}`, { cause: r.error });
    return r.data;
  };
  return {
    now: () => new Date(),
    async owner() {
      const row = ok(
        'client_mandate read',
        await sb
          .from('client_mandate')
          .select('owner')
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle(),
      );
      return row ? address.parse(row.owner) : null;
    },
    async held(hourStart, termsHash) {
      const pay = ok(
        'payments read',
        await sb
          .from('payments')
          .select('status')
          .eq('terms_hash', termsHash)
          .eq('hour_start', hourStart)
          .maybeSingle(),
      );
      if (pay?.status !== 'paused_for_owner') return null;
      const rep = ok(
        'hour_reports read',
        await sb
          .from('hour_reports')
          .select('owed_usd_micros')
          .eq('hour_start', hourStart)
          .eq('terms_hash', termsHash)
          .maybeSingle(),
      );
      return rep ? BigInt(rep.owed_usd_micros) : null;
    },
    async approved(hourStart, termsHash) {
      const { count, error } = await sb
        .from('cap_approvals')
        .select('hour_start', { count: 'exact', head: true })
        .eq('hour_start', hourStart)
        .eq('terms_hash', termsHash);
      if (error) throw new Error(`cap_approvals read: ${error.message}`, { cause: error });
      return (count ?? 0) > 0;
    },
    async grant(a) {
      const { error } = await sb.from('cap_approvals').insert({
        hour_start: a.hour_start,
        terms_hash: a.terms_hash,
        owed_usd_micros: a.owed_micros,
        approver: a.approver,
      });
      if (error?.code === '23505') return false; // lost a race with another approval
      if (error) throw new Error(`cap_approvals insert: ${error.message}`, { cause: error });
      // Stage 'ordered' without a flow_id is what the hourly resume looks for and the mandate stage re-checks.
      ok(
        'payments reset',
        await sb
          .from('payments')
          .update({
            status: 'approved_by_owner',
            status_reason: null,
            stage: 'ordered',
            updated: new Date().toISOString(),
          })
          .eq('terms_hash', a.terms_hash)
          .eq('hour_start', a.hour_start)
          .eq('status', 'paused_for_owner'),
      );
      return true;
    },
  };
}
