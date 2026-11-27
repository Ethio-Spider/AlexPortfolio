import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { env } from '../src/config/env.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });

interface SeedData {
  settings: {
    id: string;
    fullName: string;
    headline: string;
    location: string;
    bio: string;
    email: string;
    phone: string;
    githubUrl: string;
    linkedinUrl: string;
    languages: string[];
    interests: string[];
    resumePath: string;
    coursework: string[];
  };
  projects: Array<{
    id: string;
    title: string;
    summary: string;
    description: string;
    techStack: string[];
    projectUrl: string | null;
    repositoryUrl: string | null;
    repositoryPrivate: boolean;
    imagePath: string | null;
    featured: boolean;
    displayOrder: number;
  }>;
  skills: Array<{ id: string; name: string; category: string; displayOrder: number }>;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    location: string;
    startDate: string;
    endDate: string;
    status: string;
    description: string;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string;
    issuedAt: string | null;
    credentialUrl: string | null;
  }>;
  courses: string[];
  experience: [];
}

async function seed() {
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running the seed command.');
  }
  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  await prisma.adminUser.upsert({
    where: { email: env.adminEmail },
    update: { passwordHash },
    create: { email: env.adminEmail, passwordHash },
  });

  const data = JSON.parse(await readFile(fileURLToPath(new URL('./seed-data.json', import.meta.url)), 'utf8')) as SeedData;
  await prisma.portfolioSettings.upsert({ where: { id: 'main' }, update: data.settings, create: data.settings });
  for (const project of data.projects) {
    await prisma.project.upsert({ where: { id: project.id }, update: project, create: project });
  }
  for (const skill of data.skills) {
    await prisma.skill.upsert({ where: { id: skill.id }, update: skill, create: skill });
  }
  for (const education of data.education) {
    await prisma.education.upsert({ where: { id: education.id }, update: education, create: education });
  }
  for (const certification of data.certifications) {
    await prisma.certification.upsert({ where: { id: certification.id }, update: certification, create: certification });
  }
  console.info('Seeded portfolio content and administrator account.');
}

seed().catch((error: unknown) => {
  console.error('Database seed failed.', error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
