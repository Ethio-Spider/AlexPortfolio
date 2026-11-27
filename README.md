# AlexPortfolio

Alemneh Enawgaw's portfolio, rebuilt as a React + TypeScript frontend with an Express API, PostgreSQL, and a protected content dashboard. The implementation uses information verified from the supplied résumé and the owner's GitHub repositories. The original static site and its source assets remain in the repository root as a non-destructive migration reference.

## What is included

- Responsive React 19, TypeScript, Vite, Tailwind CSS, React Router, Motion, and Lucide UI.
- Dark/light theme preference, accessible navigation, projects, education, skills, courses, verified résumé download, social profiles, and contact form.
- Express 5 API with PostgreSQL via Prisma, migrations, input validation, sessions, CSRF checks, security headers, CORS, and rate limits.
- Protected admin area for profile settings, projects, skills, education, experience, credentials, contact messages, résumé, and project images.
- Résumé-backed seed content and two repository-verified projects. Both repositories are private; the portfolio labels this rather than implying public source or a public demo.

## Requirements

- Node.js 20.19+ (or 22.12+) and npm.
- PostgreSQL 14 or newer.

## Local development (Windows PowerShell)

1. Create your backend environment file and replace every example value. Do not commit it:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Configure `DATABASE_URL`, a random `SESSION_SECRET` of at least 32 characters, and the initial `ADMIN_EMAIL` and unique `ADMIN_PASSWORD` (at least 12 characters). The seed command refuses to create an administrator without both credentials.

2. Install dependencies and prepare the database:

   ```powershell
   npm install
   npm run db:generate
   npm run db:migrate:dev --workspace backend
   npm run db:seed
   ```

   Start PostgreSQL first and ensure the database named in `DATABASE_URL` exists.

3. Run the web app and API:

   ```powershell
   npm run dev
   ```

   The frontend is at `http://localhost:5173`, the API at `http://localhost:3001`, and the dashboard at `http://localhost:5173/admin`.

The API reads `backend/.env`; Vite proxies local `/api` and `/uploads` requests to the API. For a direct cross-origin API, set `VITE_API_URL` to the API origin and configure `FRONTEND_ORIGIN` to the exact frontend origin.

## API

- `GET /api/health` — checks PostgreSQL connectivity.
- `GET /api/portfolio` — public portfolio content.
- `POST /api/contact` — validates and stores a contact message.
- `GET /api/auth/csrf`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- `/api/admin/projects`, `/skills`, `/education`, `/experience`, `/certifications` — authenticated CRUD.
- `GET /api/admin/messages`, `DELETE /api/admin/messages/:id`.
- `PUT /api/admin/settings`, `POST /api/admin/uploads`.

Admin write operations require the session cookie and CSRF header. Passwords are bcrypt-hashed. Session cookies are HttpOnly, SameSite protected, and Secure in production. Uploaded files are checked by file signature as well as allowed MIME type; images and PDFs only are accepted.

## Checks

```powershell
npm run typecheck
npm test
npm run build
npm run db:generate
```

`npm run db:migrate` applies committed Prisma migrations to a configured production database. `npm run db:seed` inserts the verified initial portfolio data and creates or updates the admin using the environment credentials. Do not use sample credentials in production.

## Deployment

### Frontend — Vercel

The root `vercel.json` builds the frontend workspace and serves `frontend/dist`.

1. Import this repository into Vercel with the repository root as the project root.
2. Set `VITE_API_URL` to the deployed backend origin (no trailing slash).
3. Deploy. Verify `/admin` is served by the SPA route and that browser requests reach the API.

### Backend and PostgreSQL — Render

`render.yaml` describes an Express service, PostgreSQL database, and persistent upload disk. Set `FRONTEND_ORIGIN`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in Render before the first deployment; leave the generated session secret in Render's environment. The API needs the exact deployed frontend origin. The deployment migration and seed steps initialize the schema and admin.

The persistent disk stores uploaded project images and résumé files. If using another host, configure a persistent volume for `UPLOADS_DIR`, run `npm run db:migrate --workspace backend` and `npm run db:seed --workspace backend`, and provide the environment variables from `backend/.env.example`.

For production, prefer frontend and API hostnames under the same custom site (for example `www.example.com` and `api.example.com`) to reduce browser third-party-cookie restrictions. The API allows credentials only from `FRONTEND_ORIGIN`; HTTPS is required for production session cookies. Do not expose `DATABASE_URL`, `SESSION_SECRET`, or admin credentials to Vite or commit them.

## Verified content and migration notes

- The supplied `Alemneh_Enawgaw_FlowCV_Resume_2026-05-06.pdf` is used as the résumé download. `resume.pdf` is an incomplete 23-byte file and `pic.png` is empty; neither is used.
- The displayed education, skills, course, certificate, location, languages, interests, and contact/profile details come from the supplied résumé and existing account links.
- The e-learning platform and Java networking exercise were checked against repository source/README. The e-learning repository and Java networking repository are private.
- Previous sample-looking employment, clients/awards counters, testimonials, and generic project cards were not migrated.
- The initial site is available in the repository root; the new application lives in `frontend/` and `backend/`.
