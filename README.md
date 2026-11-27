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
   npm ci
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

`npm test` runs the frontend API-client tests and backend API tests. The backend build generates the Prisma client before compiling, so a clean install can build without a previously generated client.

`npm run db:migrate` applies committed Prisma migrations to a configured database. `npm run db:seed` creates the initial portfolio content and administrator only when they are missing; it does not overwrite dashboard-managed content or reset an existing password. Do not use sample credentials in production.

## Deployment

### Free-tier deployment

The deployment configuration avoids paid Render resources. The API uses a Render Free web service, PostgreSQL uses Neon Free, uploads use Vercel Blob on Hobby, and the frontend uses Vercel Hobby.

- **Vercel Hobby:** free for personal, non-commercial use. Its included usage is capped; Hobby usage over limits is paused rather than billed. Vercel Blob includes 1 GB/month of storage, 10,000 simple operations, and 2,000 advanced operations; Hobby users are not charged for overages, but Blob access is paused after limits are reached. See [Hobby pricing](https://vercel.com/docs/plans/hobby), [Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing), and [Vercel terms](https://vercel.com/legal/terms).
- **Render Free web service:** $0, but it spins down after 15 minutes idle, has 750 instance-hours per workspace each month, and has an ephemeral filesystem. Do not add a disk or Render database. Render can charge for certain overages if a payment method is attached; to guarantee no charges, do not add one (if one is already attached, remove it before deploying). Without a payment method, Render suspends services/builds when applicable free limits are reached. See [Render's free-service limits](https://render.com/docs/free).
- **Neon Free PostgreSQL:** $0 with no credit card required; includes 1 GB database storage, 100 compute-hours, and 5 GB public network transfer per project each month. At the free quotas, compute is suspended or writes stop rather than being billed. See [Neon's Free-plan limits](https://neon.com/faqs/free-plan-limits-and-quotas).

Create only these free resources and keep their plans unchanged:

1. Create a Neon Free project and copy its pooled PostgreSQL connection string directly into Render's `DATABASE_URL` secret field. Do not paste it into source control or chat.
2. In the Vercel Hobby project, create a Blob store and copy its read/write token directly into Render's `BLOB_READ_WRITE_TOKEN` secret field. Production requires this token because Render's filesystem is temporary.
3. Import the repository into Vercel with the repository root as the project root and the Hobby plan. Set `VITE_API_URL` to the Render API origin (no trailing slash), then deploy. The configured Vercel build produces `frontend/dist` and `/admin` is rewritten to the SPA entry point.
4. Create the Render service from `render.yaml` and explicitly select the **Free** plan. Enter `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, the exact Vercel production origin as `FRONTEND_ORIGIN`, and unique `ADMIN_EMAIL` / `ADMIN_PASSWORD` values in Render's dashboard. Keep its generated session secret. Render runs migrations and the idempotent seed at startup.
5. After deployment, verify `GET /api/health`, public portfolio content, admin sign-in and CRUD, contact submission, and file uploads. Render's Free service may take about a minute to wake after inactivity.

The Render blueprint contains only a Free web service: it creates no database, paid service, or disk. Do not enable billing, attach a payment method, or upgrade a plan. The Free database and file storage are separate Neon and Vercel resources; uploaded images and résumé files are stored as public Vercel Blob URLs. Local development continues to use `UPLOADS_DIR`.

The API allows credentials only from `FRONTEND_ORIGIN`; HTTPS is required for production session cookies. Keep `DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN`, and admin credentials out of Vite and Git.

## Verified content and migration notes

- The supplied `Alemneh_Enawgaw_FlowCV_Resume_2026-05-06.pdf` is used as the résumé download. `resume.pdf` is an incomplete 23-byte file and `pic.png` is empty; neither is used.
- The displayed education, skills, course, certificate, location, languages, interests, and contact/profile details come from the supplied résumé and existing account links.
- The e-learning platform and Java networking exercise were checked against repository source/README. The e-learning repository and Java networking repository are private.
- Previous sample-looking employment, clients/awards counters, testimonials, and generic project cards were not migrated.
- The initial site is available in the repository root; the new application lives in `frontend/` and `backend/`.
