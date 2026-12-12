import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { logger } from './shared/logger.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';

export function createApp({ authenticationService } = {}) {
  const app = express();

  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || origin === env.CLIENT_URL) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger, genReqId: () => crypto.randomUUID() }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  }));

  app.use('/api/v1', healthRouter);
  app.use('/api/v1/auth', createAuthRouter(authenticationService));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
