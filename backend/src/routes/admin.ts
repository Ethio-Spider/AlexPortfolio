import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { put } from '@vercel/blob';
import { fileTypeFromBuffer } from 'file-type';
import { Router } from 'express';
import multer from 'multer';
import { prisma } from '../database/prisma.js';
import { requireAdmin } from '../middleware/auth.js';
import { AppError } from '../middleware/errors.js';
import { env } from '../config/env.js';
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  projectSchema,
  skillSchema,
  updateSettingsSchema,
} from '../validators/content.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

function registerCrud<T extends { id: string }>(
  route: string,
  schema: { parse(value: unknown): Record<string, unknown> },
  partialSchema: { parse(value: unknown): Record<string, unknown> },
  access: {
    list: () => Promise<T[]>;
    create: (data: Record<string, unknown>) => Promise<T>;
    update: (id: string, data: Record<string, unknown>) => Promise<T>;
    remove: (id: string) => Promise<T>;
  },
) {
  adminRouter.get(`/${route}`, async (_request, response, next) => {
    try {
      response.json({ data: await access.list() });
    } catch (error) {
      next(error);
    }
  });
  adminRouter.post(`/${route}`, async (request, response, next) => {
    try {
      response.status(201).json({ data: await access.create(schema.parse(request.body)) });
    } catch (error) {
      next(error);
    }
  });
  adminRouter.put(`/${route}/:id`, async (request, response, next) => {
    try {
      response.json({ data: await access.update(request.params.id, partialSchema.parse(request.body)) });
    } catch (error) {
      next(error);
    }
  });
  adminRouter.delete(`/${route}/:id`, async (request, response, next) => {
    try {
      await access.remove(request.params.id);
      response.json({ data: null });
    } catch (error) {
      next(error);
    }
  });
}

registerCrud('projects', projectSchema, projectSchema.partial(), {
  list: () => prisma.project.findMany({ orderBy: [{ featured: 'desc' }, { displayOrder: 'asc' }] }),
  create: (data) => prisma.project.create({ data: data as Parameters<typeof prisma.project.create>[0]['data'] }),
  update: (id, data) => prisma.project.update({ where: { id }, data: data as Parameters<typeof prisma.project.update>[0]['data'] }),
  remove: (id) => prisma.project.delete({ where: { id } }),
});

registerCrud('skills', skillSchema, skillSchema.partial(), {
  list: () => prisma.skill.findMany({ orderBy: [{ category: 'asc' }, { displayOrder: 'asc' }] }),
  create: (data) => prisma.skill.create({ data: data as Parameters<typeof prisma.skill.create>[0]['data'] }),
  update: (id, data) => prisma.skill.update({ where: { id }, data: data as Parameters<typeof prisma.skill.update>[0]['data'] }),
  remove: (id) => prisma.skill.delete({ where: { id } }),
});

registerCrud('education', educationSchema, educationSchema.partial(), {
  list: () => prisma.education.findMany({ orderBy: { startDate: 'desc' } }),
  create: (data) => prisma.education.create({ data: data as Parameters<typeof prisma.education.create>[0]['data'] }),
  update: (id, data) => prisma.education.update({ where: { id }, data: data as Parameters<typeof prisma.education.update>[0]['data'] }),
  remove: (id) => prisma.education.delete({ where: { id } }),
});

registerCrud('experience', experienceSchema, experienceSchema.partial(), {
  list: () => prisma.experience.findMany({ orderBy: { startDate: 'desc' } }),
  create: (data) => prisma.experience.create({ data: data as Parameters<typeof prisma.experience.create>[0]['data'] }),
  update: (id, data) => prisma.experience.update({ where: { id }, data: data as Parameters<typeof prisma.experience.update>[0]['data'] }),
  remove: (id) => prisma.experience.delete({ where: { id } }),
});

registerCrud('certifications', certificationSchema, certificationSchema.partial(), {
  list: () => prisma.certification.findMany({ orderBy: { name: 'asc' } }),
  create: (data) => prisma.certification.create({ data: data as Parameters<typeof prisma.certification.create>[0]['data'] }),
  update: (id, data) => prisma.certification.update({ where: { id }, data: data as Parameters<typeof prisma.certification.update>[0]['data'] }),
  remove: (id) => prisma.certification.delete({ where: { id } }),
});

adminRouter.get('/messages', async (_request, response, next) => {
  try {
    const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    response.json({ data: messages });
  } catch (error) {
    next(error);
  }
});

adminRouter.delete('/messages/:id', async (request, response, next) => {
  try {
    await prisma.contactMessage.delete({ where: { id: request.params.id } });
    response.json({ data: null });
  } catch (error) {
    next(error);
  }
});

adminRouter.put('/settings', async (request, response, next) => {
  try {
    const input = updateSettingsSchema.parse(request.body);
    const settings = await prisma.portfolioSettings.update({ where: { id: 'main' }, data: input });
    response.json({ data: settings });
  } catch (error) {
    next(error);
  }
});

adminRouter.post('/uploads', upload.single('file'), async (request, response, next) => {
  try {
    if (!request.file) throw new AppError(400, 'Choose a file to upload.', 'FILE_REQUIRED');
    const kind = request.body.kind;
    const allowed = kind === 'resume'
      ? new Set(['application/pdf'])
      : kind === 'project-image'
        ? new Set(['image/jpeg', 'image/png', 'image/webp'])
        : null;
    if (!allowed) throw new AppError(400, 'Unsupported upload type.', 'UPLOAD_TYPE_INVALID');

    const detected = await fileTypeFromBuffer(request.file.buffer);
    if (!detected || !allowed.has(detected.mime)) {
      throw new AppError(400, 'The file content does not match an allowed file type.', 'FILE_TYPE_INVALID');
    }
    const filename = `${randomUUID()}.${detected.ext}`;
    let publicPath: string;
    if (env.blobReadWriteToken) {
      const blob = await put(filename, request.file.buffer, {
        access: 'public',
        contentType: detected.mime,
        token: env.blobReadWriteToken,
      });
      publicPath = blob.url;
    } else {
      await mkdir(env.uploadsDirectory, { recursive: true });
      await writeFile(path.join(env.uploadsDirectory, filename), request.file.buffer, { flag: 'wx' });
      publicPath = `/uploads/${filename}`;
    }

    if (kind === 'resume') {
      await prisma.portfolioSettings.update({ where: { id: 'main' }, data: { resumePath: publicPath } });
    }
    response.status(201).json({ data: { path: publicPath } });
  } catch (error) {
    next(error);
  }
});
