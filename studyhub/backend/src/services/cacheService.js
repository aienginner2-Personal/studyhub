/**
 * Lightweight in-memory TTL cache for fast API responses across Render + Neon.
 */
const store = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

function set(key, value, ttlMs = 60000) {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
}

function invalidatePrefix(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

function clear() {
  store.clear();
}

module.exports = {
  get,
  set,
  invalidatePrefix,
  clear
};
