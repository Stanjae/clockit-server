import { Redis } from "ioredis";
import { env } from "./env.js";
import { logger } from "../shared/utils/logger.js";

class RedisClient {
  private static instance: Redis;

  static getInstance(): Redis {
    if (!RedisClient.instance) {
      RedisClient.instance = new Redis(env.REDIS_URL, {
        retryStrategy: (times) => Math.min(times * 100, 3000),
        maxRetriesPerRequest: 3,
        enableOfflineQueue: false,
        lazyConnect: true,
      });

      RedisClient.instance.on("connect", () => logger.info("Redis connected"));
      RedisClient.instance.on("error", (err) =>
        logger.error("Redis error", err),
      );
      RedisClient.instance.on("reconnecting", () =>
        logger.warn("Redis reconnecting..."),
      );
    }
    return RedisClient.instance;
  }
}

export const redis = RedisClient.getInstance();