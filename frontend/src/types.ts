export interface PortfolioSettings {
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
  coursework: string[];
  resumePath: string | null;
}

export interface Project {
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
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  displayOrder: number;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  location: string;
  startDate: string;
  endDate: string | null;
  status: string;
  description: string;
}

export interface Experience {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string | null;
  description: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issuedAt: string | null;
  credentialUrl: string | null;
}

export interface PortfolioContent {
  settings: PortfolioSettings;
  projects: Project[];
  skills: Skill[];
  education: Education[];
  experience: Experience[];
  certifications: Certification[];
  courses: string[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface ApiError extends Error {
  status?: number;
}
