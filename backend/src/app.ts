import path from 'node:path';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { Pool } from 'pg';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireCsrf } from './middleware/auth.js';

const PgSessionStore = connectPgSimple(session);
const sessionPool = new Pool({ connectionString: env.databaseUrl, max: 5 });
const sessionStore = env.nodeEnv === 'test'
  ? new session.MemoryStore()
  : new PgSessionStore({
    pool: sessionPool,
    tableName: 'portfolio_sessions',
    createTableIfMissing: true,
    pruneSessionInterval: 15 * 60,
  });

export const app = express();
app.disable('x-powered-by');
if (env.isProduction) app.set('trust proxy', 1);
app.set('frontendOrigin', env.frontendOrigin);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: env.frontendOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
}));
app.use(express.json({ limit: '30kb', type: 'application/json' }));
app.use(session({
  name: 'portfolio.sid',
  secret: env.sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  },
}));

app.use('/uploads', express.static(env.uploadsDirectory, {
  dotfiles: 'deny',
  index: false,
  fallthrough: false,
  maxAge: '1d',
  setHeaders(response) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  },
}));
app.use('/api', publicRouter);
app.use('/api/auth', (request, response, next) => {
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) return requireCsrf(request, response, next);
  next();
}, authRouter);
app.use('/api/admin', (request, response, next) => {
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) return requireCsrf(request, response, next);
  next();
}, adminRouter);
app.use(notFound);
app.use(errorHandler);

export async function closeAppResources() {
  await sessionPool.end();
}

export function getUploadsDirectory() {
  return path.resolve(env.uploadsDirectory);
}
