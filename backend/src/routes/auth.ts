import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { prisma } from '../database/prisma.js';
import { AppError } from '../middleware/errors.js';
import { issueCsrfToken, requireAdmin, requireCsrf } from '../middleware/auth.js';
import { loginSchema } from '../validators/content.js';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Try again later.' } },
});

authRouter.get('/csrf', (request, response, next) => {
  if (!request.session.csrfToken) request.session.csrfToken = issueCsrfToken();
  request.session.save((error) => {
    if (error) return next(error);
    response.json({ data: { token: request.session.csrfToken } });
  });
});

authRouter.post('/login', loginLimiter, requireCsrf, async (request, response, next) => {
  try {
    const input = loginSchema.parse(request.body);
    const admin = await prisma.adminUser.findUnique({ where: { email: input.email } });
    const passwordMatches = admin ? await bcrypt.compare(input.password, admin.passwordHash) : false;
    if (!admin || !passwordMatches) {
      throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    await new Promise<void>((resolve, reject) => {
      request.session.regenerate((error) => error ? reject(error) : resolve());
    });
    request.session.adminId = admin.id;
    request.session.csrfToken = randomBytes(32).toString('hex');
    await new Promise<void>((resolve, reject) => {
      request.session.save((error) => error ? reject(error) : resolve());
    });
    response.json({ data: { email: admin.email } });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAdmin, async (request, response, next) => {
  try {
    const admin = await prisma.adminUser.findUnique({
      where: { id: request.session.adminId },
      select: { email: true },
    });
    if (!admin) throw new AppError(401, 'Administrator authentication is required.', 'UNAUTHENTICATED');
    response.json({ data: admin });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', requireCsrf, requireAdmin, async (request, response, next) => {
  request.session.destroy((error) => {
    if (error) return next(error);
    response.clearCookie('portfolio.sid');
    response.json({ data: null });
  });
});
