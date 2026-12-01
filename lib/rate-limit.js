import { ApiError } from "./api.js";

const buckets = globalThis.__saffronRateBuckets || new Map();
globalThis.__saffronRateBuckets = buckets;

function prune(now) {
  if (buckets.size < 5000) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Fixed-window limiter. Suitable for a single Node instance; swap for a shared
 * store (Redis) when running multiple instances behind a load balancer.
 */
export function rateLimit(key, { limit, windowMs }) {
  const now = Date.now();
  prune(now);

  let entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + windowMs };
    buckets.set(key, entry);
  }

  entry.count += 1;
  const remaining = Math.max(0, limit - entry.count);
  return {
    success: entry.count <= limit,
    remaining,
    retryAfter: Math.ceil((entry.resetAt - now) / 1000),
  };
}

export function enforceRateLimit(key, options) {
  const result = rateLimit(key, options);
  if (!result.success) {
    throw new ApiError(
      429,
      `Too many attempts. Please try again in ${result.retryAfter} seconds.`
    );
  }
  return result;
}
