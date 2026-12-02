import { json } from '../../../lib/chain';
import { loadMarket } from '../../../lib/market';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return json((await loadMarket()).value);
  } catch (e) {
    return json({ error: `market unavailable: ${(e as Error).message}` }, 503);
  }
}
