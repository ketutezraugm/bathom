import run from '../../../../lib/recorded-run.json';

export const dynamic = 'force-dynamic';

// Already in route form: bigints are decimal strings (see lib/data.ts).
export const GET = () => Response.json(run);
