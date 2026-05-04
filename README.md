# ImFired

Talent-first hiring platform connecting verified laid-off professionals and switchers directly with hiring teams.

## Architecture Baseline

- Target stack is defined in `ARCH.md`
- Engineering constraints are defined in `BUILD_RULES.md`
- Database schema is defined in `infrastructure/db/schema.sql`
- Firestore is disabled via deny-all rules in `firestore.rules`

## Current State

This repository is in migration from a Firebase-first prototype to an AWS + PostgreSQL production architecture.

## Backend Runtime (Active)

- API server entrypoint: `apps/api/src/server.ts`
- Start API: `npm run dev`
- Type check: `npm run lint`
- Database schema: `infrastructure/db/schema.sql`

## Implemented Phase-1 API Baseline

- Fastify server with CORS, Helmet, rate limiting, and safe error handling
- PostgreSQL pool plugin (`pg`) with connection health checks
- Redis plugin (`ioredis`) for cache/rate-limit coordination
- Cognito JWT verification middleware using `aws-jwt-verify`
- RBAC route guards (`talent`, `recruiter`, `admin`)
- Foundation routes:
  - `GET /api/health`
  - `GET /api/talent/profile/me`
  - `PUT /api/talent/profile`
  - `POST /api/recruiter/contacts/:talentId`

## Next Implementation Steps

1. Replace Firebase auth and data access with Cognito + Fastify + PostgreSQL APIs.
2. Migrate frontend from Vite SPA to Next.js 14 App Router.
3. Add CI/CD pipelines for lint, types, tests, and deployment workflows.
4. Integrate S3 presigned uploads, Gemini voice verification pipeline, and Elasticsearch + pgvector indexing.

## New Phase-1 Endpoints (Added)

- `GET /api/talent/verification/me` - latest verification + star status.
- `POST /api/talent/work-stories` - save 200-char work story draft and queue enrichment.
- `PUT /api/talent/privacy/recruiter-visibility` - hide/unhide from specific recruiters.
- `POST /api/talent/assessments/session` - create Gemini-backed voice assessment session.
- `GET /api/admin/ops/overview` - admin shell route for logs/errors/jobs integration health.

## Prompt Source

- AI prompts are versioned at `prompts/ai-prompts.md`.

## Local First Runbook

1. Copy `.env.example` to `.env` and keep local values:
   - `DATABASE_URL=postgresql://imfired:imfired@localhost:5432/imfired`
   - `REDIS_URL=redis://localhost:6379`
   - `LOCAL_AUTH_BYPASS=true`
2. Start infra:
   - `npm run local:infra:up`
3. Apply schema and seed:
   - `npm run db:schema:apply`
   - `npm run db:seed:dev`
4. Start services in two terminals:
   - API: `npm run dev`
   - Worker: `npm run dev:worker`
5. Health check:
   - `GET http://localhost:4000/api/health`

### Local Auth Bypass Headers

When `LOCAL_AUTH_BYPASS=true`, protected routes accept dev headers instead of Cognito:
- `x-dev-role`: `talent` | `recruiter` | `admin`
- `x-dev-sub`: any test subject id, for seeded data use:
  - talent: `dev-talent-sub`
  - recruiter: `dev-recruiter-sub`
  - admin: `dev-admin-sub`
- `x-dev-email`: optional test email
