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
import { createCareerProfileRouter } from './modules/career-profile/career-profile.routes.js';
import { createResumeRouter } from './modules/resume/resume.routes.js';

function safeRequestSerializer(req) {
  const requestPath = typeof req.url === 'string' ? req.url.split('?')[0] : '';
  const knownRouteGroup = ['/api/v1/auth', '/api/v1/profile', '/api/v1/resumes', '/api/v1/health']
    .find((group) => requestPath === group || requestPath.startsWith(`${group}/`));
  const route = knownRouteGroup || 'unmatched';
  return { id: req.id, method: req.method, route };
}

function safeResponseSerializer(res) {
  return { statusCode: res.statusCode };
}

function safeErrorSerializer(error) {
  return {
    type: error?.name,
    code: error?.code,
    statusCode: error?.statusCode
  };
}

export function createApp({
  authenticationService,
  careerProfileService,
  resumeService,
  requestLogger = logger
} = {}) {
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
  app.use(pinoHttp({
    logger: requestLogger,
    genReqId: () => crypto.randomUUID(),
    serializers: {
      req: safeRequestSerializer,
      res: safeResponseSerializer,
      err: safeErrorSerializer
    },
    customLogLevel(_req, res, error) {
      if (error || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      return 'info';
    }
  }));
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false
  }));

  app.use('/api/v1', healthRouter);
  app.use('/api/v1/auth', createAuthRouter(authenticationService));
  app.use('/api/v1/profile', createCareerProfileRouter(authenticationService, careerProfileService));
  app.use('/api/v1/resumes', createResumeRouter(authenticationService, resumeService));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
