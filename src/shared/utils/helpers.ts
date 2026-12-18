import { redis } from "../../config/redis.js";
import { AppError } from "../../middleware/error-handler.js";
import type { Request } from "express";

export function currentUserId(req: Request): string {
  if (!req.auth?.user.id) throw new AppError(401, "Authentication required");
  return req.auth.user.id;
}

// Helper wrappers with typed generics
export const redisGet = async <T>(key: string): Promise<T | null> => {
  const val = await redis.get(key);
  return val ? (JSON.parse(val) as T) : null;
};

export const redisSet = async <T>(
  key: string,
  value: T,
  ttlSeconds?: number,
): Promise<void> => {
  const serialized = JSON.stringify(value);
  if (ttlSeconds !== undefined) {
    await redis.setex(key, ttlSeconds, serialized);
  } else {
    await redis.set(key, serialized);
  }
};

export const redisDel = async (key: string): Promise<void> => {
  await redis.del(key);
};
