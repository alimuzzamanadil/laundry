import { AppError } from '../utils/AppError.js';
import { env } from '../../config/env.js';

const buckets = new Map();

export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  return (req, res, next) => {
    if (env.NODE_ENV === 'test') return next();
    const key = `${req.ip}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const entry = buckets.get(key) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    buckets.set(key, entry);

    if (entry.count > max) {
      return next(new AppError('Too many requests. Please try again later.', 429));
    }
    next();
  };
}
