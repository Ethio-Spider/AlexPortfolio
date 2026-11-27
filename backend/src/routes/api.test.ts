import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import type { AddressInfo } from 'node:net';

const mocks = vi.hoisted(() => {
  process.env.NODE_ENV = 'test';
  process.env.PORT = '3001';
  process.env.FRONTEND_ORIGIN = 'http://localhost:5173';
  process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test';
  process.env.SESSION_SECRET = 'test-session-secret-at-least-thirty-two-characters';
  process.env.BLOB_READ_WRITE_TOKEN = 'test-blob-read-write-token';
  return {
    put: vi.fn(),
    prisma: {
      $queryRaw: vi.fn(),
      portfolioSettings: { findUnique: vi.fn(), update: vi.fn() },
      project: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      skill: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      education: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      experience: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      certification: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
      contactMessage: { create: vi.fn(), findMany: vi.fn(), delete: vi.fn() },
      adminUser: { findUnique: vi.fn() },
    },
  };
});

vi.mock('../database/prisma.js', () => ({ prisma: mocks.prisma }));
vi.mock('@vercel/blob', () => ({ put: mocks.put }));

import { app, closeAppResources } from '../app.js';

describe('portfolio API', () => {
  let baseUrl: string;
  let server: ReturnType<typeof app.listen>;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('test-password-123', 4);
    mocks.prisma.$queryRaw.mockResolvedValue([{ result: 1 }]);
    mocks.prisma.portfolioSettings.findUnique.mockResolvedValue({
      id: 'main',
      fullName: 'Test Owner',
      coursework: ['Networking'],
      languages: [],
      interests: [],
    });
    mocks.prisma.project.findMany.mockResolvedValue([]);
    mocks.prisma.skill.findMany.mockResolvedValue([]);
    mocks.prisma.education.findMany.mockResolvedValue([]);
    mocks.prisma.experience.findMany.mockResolvedValue([]);
    mocks.prisma.certification.findMany.mockResolvedValue([]);
    mocks.prisma.contactMessage.create.mockResolvedValue({ id: 'message-1' });
    mocks.prisma.portfolioSettings.update.mockResolvedValue({ id: 'main' });
    mocks.put.mockResolvedValue({ url: 'https://public.blob.vercel-storage.com/resume-test.pdf' });
    mocks.prisma.adminUser.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'owner@example.com',
      passwordHash,
    });
    mocks.prisma.project.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'project-1',
      ...data,
    }));

    server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await closeAppResources();
  });

  it('serves health and published portfolio content', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    const healthBody = await health.json() as { data: { database: string } };
    expect(healthBody.data.database).toBe('connected');

    const portfolio = await fetch(`${baseUrl}/api/portfolio`);
    const body = await portfolio.json() as { data: { settings: { fullName: string }; courses: string[] } };
    expect(portfolio.status).toBe(200);
    expect(body.data.settings.fullName).toBe('Test Owner');
    expect(body.data.courses).toEqual(['Networking']);
  });

  it('validates and stores contact messages', async () => {
    const invalid = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', subject: 'Hi', message: 'Too short' }),
    });
    expect(invalid.status).toBe(400);

    const valid = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Visitor Name', email: 'visitor@example.com', subject: 'A question', message: 'A sufficiently long message.' }),
    });
    expect(valid.status).toBe(201);
    const contactBody = await valid.json() as { data: { id: string } };
    expect(contactBody.data.id).toBe('message-1');
  });

  it('requires authentication and CSRF protection for admin writes', async () => {
    const unauthorized = await fetch(`${baseUrl}/api/admin/projects`);
    expect(unauthorized.status).toBe(401);

    const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`);
    const csrfBody = await csrfResponse.json() as { data: { token: string } };
    const initialCookie = csrfResponse.headers.getSetCookie()[0].split(';')[0];
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'http://localhost:5173',
        Cookie: initialCookie,
        'X-CSRF-Token': csrfBody.data.token,
      },
      body: JSON.stringify({ email: 'owner@example.com', password: 'test-password-123' }),
    });
    expect(login.status).toBe(200);
    const authenticatedCookie = login.headers.getSetCookie()[0].split(';')[0];

    const refreshedCsrf = await fetch(`${baseUrl}/api/auth/csrf`, {
      headers: { Cookie: authenticatedCookie },
    });
    const refreshedBody = await refreshedCsrf.json() as { data: { token: string } };
    const adminCookie = authenticatedCookie;

    const forbidden = await fetch(`${baseUrl}/api/admin/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie, Origin: 'http://localhost:5173' },
      body: JSON.stringify({}),
    });
    expect(forbidden.status).toBe(403);

    const created = await fetch(`${baseUrl}/api/admin/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: adminCookie,
        Origin: 'http://localhost:5173',
        'X-CSRF-Token': refreshedBody.data.token,
      },
      body: JSON.stringify({
        title: 'Network project',
        summary: 'A real project summary.',
        description: 'A detailed explanation of the networking project.',
        techStack: ['Java'],
        projectUrl: null,
        repositoryUrl: null,
        repositoryPrivate: true,
        imagePath: null,
        featured: false,
        displayOrder: 1,
      }),
    });
    expect(created.status).toBe(201);
    const createdBody = await created.json() as { data: { id: string } };
    expect(createdBody.data.id).toBe('project-1');

    const formData = new FormData();
    formData.append('kind', 'resume');
    formData.append('file', new Blob([Buffer.from('%PDF-1.7\n')], { type: 'application/pdf' }), 'resume.pdf');
    const uploaded = await fetch(`${baseUrl}/api/admin/uploads`, {
      method: 'POST',
      headers: {
        Cookie: adminCookie,
        Origin: 'http://localhost:5173',
        'X-CSRF-Token': refreshedBody.data.token,
      },
      body: formData,
    });
    expect(uploaded.status).toBe(201);
    const uploadBody = await uploaded.json() as { data: { path: string } };
    expect(uploadBody.data.path).toBe('https://public.blob.vercel-storage.com/resume-test.pdf');
    expect(mocks.put).toHaveBeenCalledWith(
      expect.stringMatching(/^[a-f0-9-]+\.pdf$/),
      expect.any(Buffer),
      {
        access: 'public',
        contentType: 'application/pdf',
        token: 'test-blob-read-write-token',
      },
    );
    expect(mocks.prisma.portfolioSettings.update).toHaveBeenCalledWith({
      where: { id: 'main' },
      data: { resumePath: uploadBody.data.path },
    });
  });
});
