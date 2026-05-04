# ImFired Target Architecture (Production Baseline)

ImFired is built as a talent-first hiring platform with strict production controls from day one.

## Core Stack (Locked)
- Frontend: Next.js 14 App Router + Tailwind CSS
- Hosting: Cloudflare Pages
- Auth: AWS Cognito User Pools (talent + recruiter paths)
- Backend API: Node.js + Fastify on EC2 Auto Scaling Group
- Async Jobs: AWS Lambda
- Database: PostgreSQL on AWS RDS Multi-AZ + PgBouncer
- Search: Elasticsearch/OpenSearch (keyword) + pgvector (semantic)
- Cache: Redis (AWS ElastiCache)
- Files: AWS S3 private buckets with presigned URLs only
- Payments: Razorpay behind feature flag
- Observability: CloudWatch + Sentry

## Security Baseline
- JWT validation on every protected API route (Cognito)
- Role-based route access (`talent`, `recruiter`, `admin`)
- Zod validation before business logic
- Parameterized SQL only
- Secrets in AWS Secrets Manager only
- No direct S3 URL storage, S3 key only
- WAF in front of load balancer

## Data Layer
- PostgreSQL schema is defined in `infrastructure/db/schema.sql`
- All required entities, enums, and indexes are included per platform spec
- Firestore is disabled and retained only with deny-all rules for safety

## Product-Specific Additions (Locked)
- Candidate verification stars (0-5) derived from verification workflow and AI voice assessment.
- Voice assessment pipeline with Gemini for interviewer prompts and candidate voice responses.
- Recruiter visibility blocklist controlled by candidates (privacy hide per recruiter).
- Work stories (max 200 chars) as structured candidate contribution history.
- Saved recruiter searches with alert-ready metadata.

## AI Execution Model
- Primary managed model: Gemini for voice interview and extraction jobs.
- Open-source model path (for cost control and private workloads):
  - ASR: Whisper large-v3 (self-hosted on GPU).
  - Skill extraction/classification: Llama 3.1 8B instruct tuned prompts.
  - Embeddings: bge-large or e5-large for search vectors where needed.
- Queue-first architecture: API writes quickly, workers process enrichment asynchronously.

## Delivery Order
1. Foundation (infra + schema + auth middleware + CI/CD)
2. Talent onboarding + verification
3. Recruiter onboarding + feed + contacts
4. Messaging + notifications + email
5. Payments + plan enforcement
6. Admin + analytics
7. Hardening + load/perf/security validation
