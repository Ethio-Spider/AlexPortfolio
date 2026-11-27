import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { AppError } from './errors.js';

export const requireAdmin: RequestHandler = (request, _response, next) => {
  if (!request.session.adminId) {
    next(new AppError(401, 'Administrator authentication is required.', 'UNAUTHENTICATED'));
    return;
  }
  next();
};

export function issueCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

export const requireCsrf: RequestHandler = (request, _response, next) => {
  const origin = request.get('origin');
  if (origin) {
    let requestOrigin: string;
    try {
      requestOrigin = new URL(origin).origin;
    } catch {
      next(new AppError(403, 'The request origin is not allowed.', 'ORIGIN_NOT_ALLOWED'));
      return;
    }
    if (requestOrigin !== request.app.get('frontendOrigin')) {
      next(new AppError(403, 'The request origin is not allowed.', 'ORIGIN_NOT_ALLOWED'));
      return;
    }
  }

  const expected = request.session.csrfToken;
  const supplied = request.get('x-csrf-token');
  if (!expected || !supplied) {
    next(new AppError(403, 'A valid CSRF token is required.', 'CSRF_INVALID'));
    return;
  }
  const expectedBuffer = Buffer.from(expected);
  const suppliedBuffer = Buffer.from(supplied);
  if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) {
    next(new AppError(403, 'A valid CSRF token is required.', 'CSRF_INVALID'));
    return;
  }
  next();
};
