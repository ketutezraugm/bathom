import { z } from 'zod';
import { hex } from '@bathom/shared';
import { sessionCookie, verifyOperator } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

const Body = z.object({ nonce: z.string().min(1), signature: hex });

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => undefined));
  if (!body.success) return Response.json({ error: 'invalid body' }, { status: 400 });
  if (!(await verifyOperator(body.data.signature, body.data.nonce)))
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  return new Response(null, { status: 204, headers: { 'set-cookie': sessionCookie() } });
}
