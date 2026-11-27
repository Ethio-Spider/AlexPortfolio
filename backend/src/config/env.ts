import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must contain at least 32 characters'),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
  UPLOADS_DIR: z.string().default('uploads'),
}).superRefine((data, context) => {
  if (data.NODE_ENV === 'production' && !data.BLOB_READ_WRITE_TOKEN) {
    context.addIssue({
      code: 'custom',
      path: ['BLOB_READ_WRITE_TOKEN'],
      message: 'BLOB_READ_WRITE_TOKEN is required in production.',
    });
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid backend configuration: ${parsed.error.issues.map((issue) => issue.path.join('.') + ' ' + issue.message).join('; ')}`);
}

const backendRoot = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  frontendOrigin: new URL(parsed.data.FRONTEND_ORIGIN).origin,
  databaseUrl: parsed.data.DATABASE_URL,
  sessionSecret: parsed.data.SESSION_SECRET,
  blobReadWriteToken: parsed.data.BLOB_READ_WRITE_TOKEN,
  adminEmail: parsed.data.ADMIN_EMAIL?.toLowerCase(),
  adminPassword: parsed.data.ADMIN_PASSWORD,
  uploadsDirectory: path.isAbsolute(parsed.data.UPLOADS_DIR)
    ? parsed.data.UPLOADS_DIR
    : path.resolve(backendRoot, parsed.data.UPLOADS_DIR),
  isProduction: parsed.data.NODE_ENV === 'production',
};
