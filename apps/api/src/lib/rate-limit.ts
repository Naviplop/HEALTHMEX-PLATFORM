import { getRedisClient } from "../infrastructure/redis.js";
import { AppError } from "./error.js";

const RATE_LIMIT_WINDOW_SECONDS = Number(process.env.RATE_LIMIT_WINDOW_SECONDS ?? 60);
const RATE_LIMIT_MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 10);

export class RateLimitError extends AppError {
  constructor(message = "Too many requests. Please try again later.") {
    super(message, 429, "RateLimitError");
  }
}

export async function checkRateLimit(
  key: string,
  maxRequests: number = RATE_LIMIT_MAX_REQUESTS,
  windowSeconds: number = RATE_LIMIT_WINDOW_SECONDS
): Promise<void> {
  const redis = getRedisClient();
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);
  const windowKey = `ratelimit:${key}:${windowStart}`;

  const current = await redis.incr(windowKey);
  if (current === 1) {
    await redis.expire(windowKey, windowSeconds);
  }

  if (current > maxRequests) {
    throw new RateLimitError();
  }
}

export function rateLimit(
  maxRequests: number = RATE_LIMIT_MAX_REQUESTS,
  windowSeconds: number = RATE_LIMIT_WINDOW_SECONDS
) {
  return async (request: { ip: string; url: string }): Promise<void> => {
    const identifier = request.ip ?? "unknown";
    await checkRateLimit(`${identifier}:${request.url}`, maxRequests, windowSeconds);
  };
}

export { RATE_LIMIT_WINDOW_SECONDS, RATE_LIMIT_MAX_REQUESTS };
