import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { prisma } from '../database/prisma.js';
import { contactSchema } from '../validators/content.js';

export const publicRouter = Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many messages were submitted. Please try again later.' } },
});

publicRouter.get('/health', async (_request, response, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ data: { status: 'ok', database: 'connected' } });
  } catch (error) {
    next(error);
  }
});

publicRouter.get('/portfolio', async (_request, response, next) => {
  try {
    const [settings, projects, skills, education, experience, certifications] = await Promise.all([
      prisma.portfolioSettings.findUnique({ where: { id: 'main' } }),
      prisma.project.findMany({ orderBy: [{ featured: 'desc' }, { displayOrder: 'asc' }] }),
      prisma.skill.findMany({ orderBy: [{ category: 'asc' }, { displayOrder: 'asc' }] }),
      prisma.education.findMany({ orderBy: { startDate: 'desc' } }),
      prisma.experience.findMany({ orderBy: { startDate: 'desc' } }),
      prisma.certification.findMany({ orderBy: { name: 'asc' } }),
    ]);
    if (!settings) {
      response.status(503).json({ error: { code: 'CONTENT_NOT_INITIALIZED', message: 'Portfolio content has not been initialized. Run the database seed command.' } });
      return;
    }
    response.json({
      data: {
        settings,
        projects,
        skills,
        education,
        experience,
        certifications,
        courses: settings.coursework,
      },
    });
  } catch (error) {
    next(error);
  }
});

publicRouter.post('/contact', contactLimiter, async (request, response, next) => {
  try {
    const input = contactSchema.parse(request.body);
    const message = await prisma.contactMessage.create({ data: input });
    response.status(201).json({ data: { id: message.id } });
  } catch (error) {
    next(error);
  }
});
