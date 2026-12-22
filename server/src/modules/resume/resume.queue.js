import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import pino from 'pino';
import { env } from '../../config/env.js';

const logger = pino();
const connection = new IORedis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: null,
  enableOfflineQueue: false
});
let redisOutageLogged = false;
connection.on('error', (error) => {
  if (redisOutageLogged) return;
  redisOutageLogged = true;
  logger.warn({ errorCode: error.code }, 'Resume queue Redis connection error');
});
connection.on('ready', () => {
  redisOutageLogged = false;
});

export const resumeQueue = new Queue(env.RESUME_QUEUE_NAME, { connection });

export async function enqueueResumeProcessing(payload) {
  return resumeQueue.add('resume.process', payload, {
    jobId: `resume-${payload.resumeId}-${payload.processingAttemptId}`,
    attempts: env.RESUME_RETRY_ATTEMPTS,
    backoff: { type: 'exponential', delay: env.RESUME_RETRY_DELAY_MS },
    removeOnComplete: { age: 24 * 60 * 60, count: 500 },
    removeOnFail: { age: 7 * 24 * 60 * 60, count: 1000 }
  });
}
