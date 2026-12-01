import { recordedHour } from '../../../../lib/sample';

export const dynamic = 'force-dynamic';

// Routes send bigints as decimal strings (see lib/data.ts).
export const GET = () =>
  new Response(
    JSON.stringify(recordedHour(), (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v)),
    { headers: { 'content-type': 'application/json' } },
  );
