export function createTtlCache(ttlMs, load) {
  let cached;

  return {
    get() {
      if (cached && cached.expiresAt > Date.now()) return cached.value;
      const entry = { expiresAt: Infinity };
      cached = entry;
      entry.value = Promise.resolve().then(load).then(
        (value) => {
          entry.expiresAt = Date.now() + ttlMs;
          return value;
        },
        (error) => {
          if (cached === entry) cached = undefined;
          throw error;
        }
      );
      return entry.value;
    },
    clear() {
      cached = undefined;
    },
  };
}
