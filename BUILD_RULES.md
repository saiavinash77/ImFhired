# ImFired Engineering Rules

These are mandatory build constraints for all contributors.

1. TypeScript only across frontend, backend, and Lambda jobs.
2. Validate every request body/query/params with Zod before logic.
3. Use parameterized SQL only; never concatenate user input.
4. Use presigned S3 URLs only for document access (15-minute expiry).
5. Catch, log (Sentry), and return safe generic errors.
6. Validate Cognito JWT and role on every protected route.
7. Check Redis cache before high-frequency DB reads.
8. Send emails asynchronously through SES-triggered jobs.
9. Never expose talent phone/email before contact acceptance.
10. Keep risky features behind feature flags.
11. Mobile-first UI; always test narrow width states.
12. Every screen includes loading, empty, and error states.
13. Paginate all list endpoints (default 20, max 100).
14. Recalculate profile completion on each profile update.
15. Ship core outcomes first; avoid speculative scope.

## Current Migration Decision

- Firestore is no longer an active source of truth.
- PostgreSQL on RDS is the primary database.
- Any legacy Firebase artifacts must remain deny-all or be removed.
