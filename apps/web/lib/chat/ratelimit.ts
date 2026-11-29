export const CALLS_PER_HOUR = 20;
export const DAILY_TOKEN_BUDGET = 2_000_000;
// Held per call until it reports real usage, so parallel calls can't overshoot the budget.
export const TOKEN_RESERVE = 50_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

// shortcut: single-instance limiter; move to Supabase if web scales
export function createLimiter(now: () => number) {
  const windows = new Map<string, { start: number; count: number }>();
  let day = { index: -1, tokens: 0 };
  const today = () => {
    const index = Math.floor(now() / DAY_MS);
    if (day.index !== index) day = { index, tokens: 0 };
    return day;
  };

  return {
    /** Counts the call. 'budget' means the global daily token budget is spent. */
    check(session: string): 'ok' | 'rate' | 'budget' {
      const t = now();
      if (today().tokens + TOKEN_RESERVE > DAILY_TOKEN_BUDGET) return 'budget';
      let w = windows.get(session);
      if (!w || t - w.start >= HOUR_MS) windows.set(session, (w = { start: t, count: 0 }));
      if (++w.count > CALLS_PER_HOUR) return 'rate';
      today().tokens += TOKEN_RESERVE;
      return 'ok';
    },
    /** Real usage of a call; pass `used - TOKEN_RESERVE` to settle a reserved call. */
    addTokens(n: number) {
      today().tokens += n;
    },
  };
}
