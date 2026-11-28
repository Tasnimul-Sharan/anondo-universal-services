# AUSL Career Portal & Recruitment Administration Setup

Career portal (`/career-opportunities`), shareable job circulars (`/career-opportunities/[id]`), and administration workspace (`/admin`) for **Anondo Universal Services Limited (AUSL)**, powered by **Lakebase Postgres on Neon** and **Cloudinary Authenticated Storage**.

## 1. Environment Variables (`.env.local`)

Provisioned via `neon deploy` and configured in `.env.local`:

```dotenv
DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://.../neondb?sslmode=require
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

- **Application queries** use pooled `DATABASE_URL` via `node-postgres` (`pg.Pool`) attached with `@vercel/functions` (`attachDatabasePool`).
- **Schema migrations** (`npm run db:migrate`) use direct `DATABASE_URL_UNPOOLED`.
- **CV files** (`PDF`, `DOC`, `DOCX`, max `3 MB`) are validated by binary file signature and uploaded to Cloudinary as `raw` + `authenticated` under `recruitment/ausl/cvs/`.

## 2. Database Schema & Migrations

Run the idempotent schema migration anytime against Neon:

```bash
npm run db:migrate
```

## 3. First-Time Administrator Setup

1. Start the app (`npm run dev` or `npm start`) and visit `/admin/login`.
2. When no administrator exists yet in `recruitment_admins`, `/admin/login` automatically displays **Initialize Primary Admin**.
3. Create your owner account (minimum 12-character password). Public initialization locks permanently as soon as the first administrator is created.
4. Additional staff accounts can be added or revoked anytime from **Admin → Admin Team**.

## 4. Verification Commands

```bash
npm run test:recruitment
npm run build
```
