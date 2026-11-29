import { handleApprove, liveApproveDeps } from './handler';

export const dynamic = 'force-dynamic';

// The owner's wallet signature is the credential; no session cookie.
export async function POST(req: Request) {
  const raw = await req.text();
  try {
    return await handleApprove(raw, liveApproveDeps());
  } catch (e) {
    return Response.json({ error: `approve: ${(e as Error).message}` }, { status: 503 });
  }
}
