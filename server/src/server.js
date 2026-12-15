import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { logger } from './shared/logger.js';
import { connectRedis, disconnectRedis } from './shared/redis.js';

async function start() {
  await connectDatabase();
  if (env.NODE_ENV === 'production') await connectRedis();
  const app = createApp();
  const server = createServer(app);

  server.listen(env.PORT, () => logger.info({ port: env.PORT }, 'CareerPilot API started'));

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutdown requested');
    server.close(async () => {
      if (env.NODE_ENV === 'production') await disconnectRedis();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  logger.fatal({
    errorName: error?.name,
    errorCode: error?.code
  }, 'API startup failed');
  process.exit(1);
});
