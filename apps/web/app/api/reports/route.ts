import { db, dbRoute, must } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

// Reads payments_public only: the payments table is not exposed to web routes.
export const GET = () =>
  dbRoute('reports', async () => {
    const reports = must(
      await db()
        .from('hour_reports')
        .select('*')
        .eq('source', 'live')
        .order('hour_start', { ascending: false })
        .limit(24),
    );
    const pays = must(
      await db()
        .from('payments_public')
        .select('*')
        .eq('source', 'live')
        .in(
          'hour_start',
          reports.map((r) => r.hour_start),
        ),
    );
    return reports.map((r) => ({
      ...r,
      payment: pays.find((p) => p.hour_start === r.hour_start) ?? null,
    }));
  });
