import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const Env = z.object({ SUPABASE_URL: z.url(), SUPABASE_ANON_KEY: z.string().min(1) });

// Anon key only: public routes never see service-role data.
export const db = () => {
  const parsed = Env.safeParse(process.env);
  if (!parsed.success) throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set');
  const env = parsed.data;
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
};

/** Run a public DB read; failures become a JSON error naming the route. */
export async function dbRoute(route: string, run: () => Promise<unknown>) {
  try {
    return Response.json(await run());
  } catch (e) {
    const status = e instanceof z.ZodError ? 400 : 503;
    const message = e instanceof Error ? e.message : String(e);
    return Response.json({ error: `${route}: ${message}` }, { status });
  }
}

export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error || r.data == null) throw new Error(r.error?.message ?? 'no data');
  return r.data;
}
