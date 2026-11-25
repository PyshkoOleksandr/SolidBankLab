/**
 * Dual-layer TTL Cache (in-memory Map + localStorage persistence).
 * Speeds up repeated GET queries and supports prefix-based invalidation after mutations.
 */
export class CacheManager {
  constructor(namespace = "sb_cache_v1", defaultTtlMs = 45000) {
    this.namespace = namespace;
    this.defaultTtlMs = defaultTtlMs;
    this.memory = new Map();
  }

  _storageKey(key) {
    return `${this.namespace}:${key}`;
  }

  get(key) {
    const now = Date.now();
    const memEntry = this.memory.get(key);
    if (memEntry) {
      if (memEntry.expiresAt > now) {
        return memEntry.value;
      }
      this.memory.delete(key);
    }

    try {
      const raw = localStorage.getItem(this._storageKey(key));
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (parsed.expiresAt > now) {
        this.memory.set(key, parsed);
        return parsed.value;
      }
      localStorage.removeItem(this._storageKey(key));
    } catch {
      return null;
    }

    return null;
  }

  set(key, value, ttlMs = this.defaultTtlMs) {
    const entry = {
      value,
      expiresAt: Date.now() + ttlMs
    };
    this.memory.set(key, entry);

    try {
      localStorage.setItem(this._storageKey(key), JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  invalidate(key) {
    this.memory.delete(key);
    try {
      localStorage.removeItem(this._storageKey(key));
    } catch {
      // Ignore storage errors
    }
  }

  invalidatePrefix(prefix) {
    for (const key of this.memory.keys()) {
      if (key.startsWith(prefix)) {
        this.memory.delete(key);
      }
    }

    try {
      const fullPrefix = this._storageKey(prefix);
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith(fullPrefix)) {
          keysToRemove.push(storageKey);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }
}

export const apiCache = new CacheManager();
