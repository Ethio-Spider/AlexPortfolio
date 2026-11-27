import { describe, expect, it } from 'vitest';
import { contactSchema, projectSchema, settingsSchema } from './content.js';

describe('contactSchema', () => {
  it('trims valid contact details and preserves safe multiline message text', () => {
    const result = contactSchema.parse({
      name: '  Alemneh  ',
      email: ' person@example.com ',
      subject: ' Hello there ',
      message: 'First line\nSecond line',
    });

    expect(result).toEqual({
      name: 'Alemneh',
      email: 'person@example.com',
      subject: 'Hello there',
      message: 'First line\nSecond line',
    });
  });

  it('rejects invalid addresses, short messages, and unexpected properties', () => {
    expect(contactSchema.safeParse({
      name: 'A',
      email: 'not-an-email',
      subject: 'Hi',
      message: 'Short',
      admin: true,
    }).success).toBe(false);
  });
});

describe('projectSchema', () => {
  const validProject = {
    title: 'Networking exercise',
    summary: 'A short project summary.',
    description: 'A more detailed description.',
    techStack: ['Java'],
    projectUrl: null,
    repositoryUrl: 'https://github.com/Ethio-Spider/JavaNetworking',
    repositoryPrivate: true,
    imagePath: '/uploads/portrait.webp',
    featured: false,
    displayOrder: 1,
  };

  it('accepts verified project metadata and safe local upload paths', () => {
    expect(projectSchema.safeParse(validProject).success).toBe(true);
  });

  it('rejects scriptable image paths and non-HTTPS remote images', () => {
    expect(projectSchema.safeParse({ ...validProject, imagePath: 'javascript:alert(1)' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...validProject, imagePath: 'http://example.com/image.jpg' }).success).toBe(false);
  });
});

describe('settingsSchema', () => {
  it('requires a GitHub profile URL on github.com', () => {
    const settings = {
      fullName: 'Alemneh Enawgaw',
      headline: 'IT student',
      location: 'Bahir Dar, Ethiopia',
      bio: 'A sufficiently long professional profile summary.',
      email: 'person@example.com',
      phone: '',
      githubUrl: 'https://github.com/Ethio-Spider',
      linkedinUrl: 'https://www.linkedin.com/in/alemneh-e-051152388',
      languages: ['Amharic'],
      interests: ['Networking'],
      coursework: ['Computer Networking'],
    };
    expect(settingsSchema.safeParse(settings).success).toBe(true);
    expect(settingsSchema.safeParse({ ...settings, githubUrl: 'https://example.com/profile' }).success).toBe(false);
  });
});
