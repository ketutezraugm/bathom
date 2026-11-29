/** TTL cache that keeps the last good value: a failed load serves it marked stale. */
export function createCache<T>(ttlMs: number, now: () => number = Date.now) {
  let last: { value: T; at: number } | undefined;
  return async (load: () => Promise<T>) => {
    if (last && now() - last.at < ttlMs) return { value: last.value, asOf: last.at, stale: false };
    try {
      last = { value: await load(), at: now() };
      return { value: last.value, asOf: last.at, stale: false };
    } catch (cause) {
      if (!last) throw cause;
      return { value: last.value, asOf: last.at, stale: true };
    }
  };
}
