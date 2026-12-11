import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import pino from 'pino';

const logger = pino({ level: 'info' });
const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

new Worker('careerpilot', async (job) => {
  logger.info({ jobId: job.id, jobName: job.name }, 'Worker received foundation job');
  return { acknowledged: true };
}, { connection });

logger.info({ redisUrl }, 'CareerPilot worker started');

const shutdown = async () => {
  await connection.quit();
  process.exit(0);
};

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
