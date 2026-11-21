# Deployment Guide

This describes how to deploy FinSphere Voice to production. No live deployment has
been performed in this environment — this is the procedure to follow with real
credentials and infrastructure.

## Prerequisites (not available in this sandbox)

- A registered domain and DNS access.
- A managed PostgreSQL instance (e.g. RDS, Cloud SQL, Supabase, Neon).
- A managed Redis instance (e.g. Upstash, ElastiCache).
- An S3-compatible private object storage bucket.
- Real STT / TTS / LLM / OCR provider accounts and API keys.
- A hosting target for the backend (Fly.io, Railway, Render, ECS, etc.) and the
  frontend (Vercel is the natural fit for Next.js).

## Backend deployment

1. Provision PostgreSQL and Redis; note connection strings.
2. Set every variable in `backend/.env.example` with real values in your hosting
   provider's secret manager. Never commit `.env`.
3. Run `npx prisma migrate deploy` against the production database as part of your
   release pipeline (not `migrate dev`).
4. Build and run the Docker image in `backend/Dockerfile`, or run `npm run build &&
   npm run start:prod` directly on the host.
5. Point your domain's API subdomain (e.g. `api.yourdomain.com`) at the backend.
6. Configure `CORS_ALLOWED_ORIGINS` to the exact frontend origin(s).

## Frontend deployment

1. Deploy `/frontend` to Vercel (or any Next.js-compatible host) as an independent
   project with its own build pipeline.
2. Set `NEXT_PUBLIC_API_BASE_URL` to the deployed backend's public API URL.
3. Confirm the production build has no source maps exposing backend internals
   (`productionBrowserSourceMaps: false` is already set in `next.config.mjs`).

## Background workers

Agent monitoring, scheduled reminders and document extraction should run via a
BullMQ worker process connected to the same Redis instance, deployed as a separate
long-running process/service from the HTTP API.

## Monitoring, backups, recovery

- Wire `OTEL_EXPORTER_OTLP_ENDPOINT` and `SENTRY_DSN` to real observability
  backends before launch.
- Configure automated daily database backups and periodically run a restore drill
  against a staging database to confirm backups are valid.
- Define and document data retention and account-deletion SLAs before commercial
  launch, and obtain legal/privacy review for Indian data protection and financial
  regulations (PRD section 18 — not yet performed).

## What this repository does NOT include

- A live, running production deployment or verified domain.
- Trained/benchmarked speech models or a measured word-error-rate report.
- Completed legal/compliance review.
- Load test results against production infrastructure.

These are flagged explicitly in `docs/IMPLEMENTATION_REPORT.md` as blocked by
missing credentials/infrastructure, not silently assumed complete.
