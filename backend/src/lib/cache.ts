type CacheEntry = {
  data: any;
  expiry: number;
};

class SimpleCache {
  private cache: Map<string, CacheEntry> = new Map();

  set(key: string, data: any, ttlSeconds: number = 60) {
    console.log(`[REDIS-MOCK] Caching key: ${key} for ${ttlSeconds}s`);
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttlSeconds * 1000
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) {
      console.log(`[REDIS-MOCK] Cache MISS for key: ${key}`);
      return null;
    }
    if (Date.now() > entry.expiry) {
      console.log(`[REDIS-MOCK] Cache EXPIRED for key: ${key}`);
      this.cache.delete(key);
      return null;
    }
    console.log(`[REDIS-MOCK] Cache HIT for key: ${key}`);
    return entry.data;
  }

  invalidate(key: string) {
    this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }
}

export const mockRedis = new SimpleCache();
