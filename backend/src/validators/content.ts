import { z } from 'zod';

const safeText = (minimum: number, maximum: number) => z.string()
  .trim()
  .min(minimum)
  .max(maximum)
  .transform((value) => value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''));

function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isHttpsUrlForHost(value: string, hosts: string[]): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && hosts.includes(url.hostname);
  } catch {
    return false;
  }
}

const optionalUrl = z.preprocess(
  (value) => value === '' ? null : value,
  z.string().url().refine(isHttpUrl, 'URL must use HTTP or HTTPS').nullable().optional(),
);
const optionalImagePath = z.preprocess(
  (value) => value === '' ? null : value,
  z.union([
    z.string().regex(/^\/uploads\/[a-zA-Z0-9._-]+$/),
    z.string().url().refine(isHttpsUrl, 'Image URLs must use HTTPS'),
  ]).nullable().optional(),
);

export const contactSchema = z.object({
  name: safeText(2, 100),
  email: z.string().trim().email().max(254),
  subject: safeText(4, 160),
  message: safeText(10, 5000),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(200),
}).strict();

export const projectSchema = z.object({
  title: safeText(2, 120),
  summary: safeText(5, 400),
  description: safeText(5, 4000),
  techStack: z.array(safeText(1, 50)).max(20),
  projectUrl: optionalUrl,
  repositoryUrl: optionalUrl,
  repositoryPrivate: z.boolean(),
  imagePath: optionalImagePath,
  featured: z.boolean(),
  displayOrder: z.number().int().min(0).max(10000),
}).strict();

export const skillSchema = z.object({
  name: safeText(1, 80),
  category: safeText(1, 80),
  displayOrder: z.number().int().min(0).max(10000),
}).strict();

export const educationSchema = z.object({
  institution: safeText(2, 160),
  degree: safeText(2, 160),
  location: safeText(2, 120),
  startDate: safeText(1, 40),
  endDate: z.string().trim().max(40).nullable().optional(),
  status: safeText(1, 80),
  description: safeText(1, 2000),
}).strict();

export const experienceSchema = z.object({
  company: safeText(2, 160),
  role: safeText(2, 160),
  location: safeText(2, 120),
  startDate: safeText(1, 40),
  endDate: z.string().trim().max(40).nullable().optional(),
  description: safeText(1, 3000),
}).strict();

export const certificationSchema = z.object({
  name: safeText(2, 160),
  issuer: z.string().trim().max(160).default(''),
  issuedAt: z.string().trim().max(40).nullable().optional(),
  credentialUrl: optionalUrl,
}).strict();

export const settingsSchema = z.object({
  fullName: safeText(2, 120),
  headline: safeText(2, 180),
  location: safeText(2, 120),
  bio: safeText(10, 3000),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40),
  githubUrl: z.string().url().refine((value) => isHttpsUrlForHost(value, ['github.com', 'www.github.com']), 'A GitHub profile URL is required'),
  linkedinUrl: z.string().url().refine((value) => isHttpsUrlForHost(value, ['linkedin.com', 'www.linkedin.com']), 'A LinkedIn profile URL is required'),
  languages: z.array(safeText(1, 60)).max(20),
  interests: z.array(safeText(1, 80)).max(30),
  coursework: z.array(safeText(1, 180)).max(40),
}).strict();

export const updateSettingsSchema = settingsSchema.partial();
