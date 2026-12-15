import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../shared/logger.js';
import { User } from '../modules/auth/models/User.js';
import { RefreshSession } from '../modules/auth/models/RefreshSession.js';
import { CareerProfile } from '../modules/career-profile/models/CareerProfile.js';

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGO_URI, { maxPoolSize: 10 });
  await Promise.all([User.init(), RefreshSession.init(), CareerProfile.init()]);
  logger.info('MongoDB connected');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected');
}
