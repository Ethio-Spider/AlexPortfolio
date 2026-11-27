import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import { ZodError } from 'zod';
import multer from 'multer';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code = 'REQUEST_ERROR',
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound: RequestHandler = (_request, _response, next) => {
  next(new AppError(404, 'The requested API resource was not found.', 'NOT_FOUND'));
};

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the submitted information.',
        details: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      },
    });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      response.status(409).json({ error: { code: 'CONFLICT', message: 'A record with that value already exists.' } });
      return;
    }
    if (error.code === 'P2025') {
      response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested record was not found.' } });
      return;
    }
  }
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    response.status(status).json({ error: { code: error.code, message: error.code === 'LIMIT_FILE_SIZE' ? 'The uploaded file is too large.' : 'The uploaded file could not be accepted.' } });
    return;
  }
  if (typeof error === 'object' && error !== null && 'status' in error && error.status === 404) {
    response.status(404).json({ error: { code: 'NOT_FOUND', message: 'The requested file was not found.' } });
    return;
  }
  console.error('Unhandled API error', {
    method: request.method,
    path: request.path,
    error: error instanceof Error ? error.message : 'Unknown error',
  });
  response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.' } });
};
