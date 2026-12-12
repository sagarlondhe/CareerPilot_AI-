import Redis from 'ioredis';
import { env } from '../config/env.js';

export const redisClient = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false
});

export async function connectRedis() {
  if (redisClient.status === 'wait') await redisClient.connect();
}

export async function disconnectRedis() {
  if (redisClient.status !== 'end') await redisClient.quit();
}
