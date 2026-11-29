import { z } from 'zod';
import { db, dbRoute, must } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

const Query = z.object({ limit: z.coerce.number().int().min(1).max(50).default(20) });

// Seed rows (source != 'live') are demo-only.
export const GET = (req: Request) =>
  dbRoute('feed', async () => {
    const { limit } = Query.parse(Object.fromEntries(new URL(req.url).searchParams));
    return must(
      await db()
        .from('actions')
        .select('*')
        .eq('source', 'live')
        .order('ts', { ascending: false })
        .limit(limit),
    );
  });
