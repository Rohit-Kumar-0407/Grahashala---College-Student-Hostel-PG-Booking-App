import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { requestContext } from './middlewares/requestContext.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { usersRouter } from './modules/users/users.routes.js';
import { collegesRouter } from './modules/colleges/colleges.routes.js';
import { uploadsRouter } from './modules/uploads/uploads.routes.js';
import { propertiesRouter } from './modules/properties/properties.routes.js';
import { publicPropertiesRouter } from './modules/properties/public.properties.routes.js';
import { roomsRouter } from './modules/rooms/rooms.routes.js';
import { bedsRouter } from './modules/beds/beds.routes.js';
import { bookingsRouter } from './modules/bookings/bookings.routes.js';
import { ownerBookingsRouter } from './modules/bookings/owner.bookings.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { generalRateLimit } from './middlewares/rateLimit.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestContext);
  app.use(pinoHttp({ logger, genReqId: (req) => req.requestId, customProps: (req) => ({ requestId: req.requestId }) }));
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_URL ?? true, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api/v1', generalRateLimit);

  app.use('/api/v1', healthRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1', usersRouter);
  app.use('/api/v1', collegesRouter);
  app.use('/api/v1', uploadsRouter);
  app.use('/api/v1', propertiesRouter);
  app.use('/api/v1', publicPropertiesRouter);
  app.use('/api/v1', roomsRouter);
  app.use('/api/v1', bedsRouter);
  app.use('/api/v1', bookingsRouter);
  app.use('/api/v1', ownerBookingsRouter);
  app.use('/api/v1', notificationsRouter);
  app.use('/api/v1', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}




