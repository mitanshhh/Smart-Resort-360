import Redis from "ioredis";

export interface RateLimitConfig {
  max: number;
  windowMs: number;
  keyPrefix: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  total: number;
}

class InMemoryRateLimiter {
  private store = new Map<string, { count: number; resetTime: number }>();
  
  async limit(key: string, config: RateLimitConfig): Promise<RateLimitResult> {
    const now = Date.now();
    const resetTime = Math.ceil((now + config.windowMs) / 1000);
    
    const record = this.store.get(key);
    
    if (!record || record.resetTime < now / 1000) {
      this.store.set(key, { count: 1, resetTime });
      return {
        allowed: true,
        remaining: config.max - 1,
        resetTime,
        total: config.max,
      };
    }
    
    if (record.count >= config.max) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: record.resetTime,
        total: config.max,
      };
    }
    
    record.count++;
    return {
      allowed: true,
      remaining: config.max - record.count,
      resetTime: record.resetTime,
      total: config.max,
    };
  }
  
  cleanup(): void {
    const now = Date.now() / 1000;
    Array.from(this.store.entries()).forEach(([key, record]) => {
      if (record.resetTime < now) {
        this.store.delete(key);
      }
    });
  }
}

// Global instances
let redis: Redis | null = null;
let redisAvailable = false;
const memoryLimiter = new InMemoryRateLimiter();

// Cleanup memory store every 5 minutes
setInterval(() => memoryLimiter.cleanup(), 5 * 60 * 1000);

export function initRateLimiter(): void {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return;
  }
  
  try {
    redis = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) return null;
        return Math.min(times * 100, 3000);
      },
      lazyConnect: true,
    });
    
    redis.on("connect", () => {
      redisAvailable = true;
    });
    
    redis.on("error", () => {
      redisAvailable = false;
    });
    
    redis.connect().catch(() => {
      redisAvailable = false;
    });
  } catch {
    redisAvailable = false;
  }
}

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const fullKey = config.keyPrefix + ":" + key;
  
  if (redisAvailable && redis) {
    try {
      return await redisRateLimit(redis, fullKey, config);
    } catch {
      redisAvailable = false;
    }
  }
  
  return memoryLimiter.limit(fullKey, config);
}

async function redisRateLimit(
  client: Redis,
  key: string,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const resetTime = Math.ceil((now + config.windowMs) / 1000);
  
  const multi = client.multi();
  multi.zremrangebyscore(key, 0, windowStart);
  multi.zcard(key);
  multi.zadd(key, now, now + ":" + Math.random().toString(36).substring(7));
  multi.expire(key, Math.ceil(config.windowMs / 1000) + 1);
  
  const results = await multi.exec();
  const count = (results?.[1]?.[1] as number) || 0;
  
  if (count >= config.max) {
    await client.zrem(key, now + ":" + Math.random().toString(36).substring(7));
    return {
      allowed: false,
      remaining: 0,
      resetTime,
      total: config.max,
    };
  }
  
  return {
    allowed: true,
    remaining: config.max - count - 1,
    resetTime,
    total: config.max,
  };
}

export const RATE_LIMITS = {
  otpRequest: { max: 5, windowMs: 5 * 60 * 1000, keyPrefix: "rl:otp:req" },
  otpVerify: { max: 5, windowMs: 5 * 60 * 1000, keyPrefix: "rl:otp:verify" },
  authLogout: { max: 10, windowMs: 60 * 1000, keyPrefix: "rl:auth:logout" },
  chat: { max: 30, windowMs: 60 * 1000, keyPrefix: "rl:chat" },
  guestRequest: { max: 10, windowMs: 60 * 1000, keyPrefix: "rl:guest:req" },
  adminAction: { max: 60, windowMs: 60 * 1000, keyPrefix: "rl:admin" },
  staffAction: { max: 120, windowMs: 60 * 1000, keyPrefix: "rl:staff" },
} as const;

export async function rateLimit(
  identifier: string,
  type: keyof typeof RATE_LIMITS
): Promise<{ success: boolean; headers: Record<string, string> }> {
  const config = RATE_LIMITS[type];
  const result = await checkRateLimit(identifier, config);
  
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(config.max),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetTime),
  };
  
  if (!result.allowed) {
    headers["Retry-After"] = String(Math.max(1, result.resetTime - Math.ceil(Date.now() / 1000)));
    return { success: false, headers };
  }
  
  return { success: true, headers };
}
