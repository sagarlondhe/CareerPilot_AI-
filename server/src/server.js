import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { logger } from './shared/logger.js';

async function start() {
  await connectDatabase();
  const app = createApp();
  const server = createServer(app);

  server.listen(env.PORT, () => logger.info({ port: env.PORT }, 'CareerPilot API started'));

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutdown requested');
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  logger.fatal({ err: error }, 'API startup failed');
  process.exit(1);
});
