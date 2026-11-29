/**
 * TTL cache that keeps the last good value: a failed load serves it marked stale.
 * Concurrent callers share one in-flight load, and a failure is not retried for one TTL,
 * so a public route never multiplies calls against the rate-limited RPC.
 */
export function createCache<T>(ttlMs: number, now: () => number = Date.now) {
  let last: { value: T; at: number } | undefined;
  let inflight: Promise<void> | undefined;
  let failed: { at: number; cause: unknown } | undefined;
  const fresh = (l: { value: T; at: number }) => ({ value: l.value, asOf: l.at, stale: false });
  const stale = (l: { value: T; at: number }) => ({ value: l.value, asOf: l.at, stale: true });

  return async (load: () => Promise<T>) => {
    if (last && now() - last.at < ttlMs) return fresh(last);
    if (failed && now() - failed.at < ttlMs) {
      if (last) return stale(last);
      throw failed.cause;
    }
    inflight ??= load()
      .then(
        (value) => {
          last = { value, at: now() };
          failed = undefined;
        },
        (cause: unknown) => {
          failed = { at: now(), cause };
        },
      )
      .finally(() => {
        inflight = undefined;
      });
    await inflight;
    if (last && !failed) return fresh(last);
    if (last) return stale(last);
    throw failed?.cause;
  };
}
