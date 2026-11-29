import { db, dbRoute, must } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export const GET = () =>
  dbRoute(
    'terms',
    async () =>
      must(
        await db()
          .from('terms_history')
          .select('json')
          .order('first_seen', { ascending: false })
          .limit(1)
          .single(),
      ).json,
  );
