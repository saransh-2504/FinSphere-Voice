# FinSphere Voice

A voice-first financial operating system for Indian small businesses, built as two
independent applications:

- **`/backend`** — NestJS + Prisma + PostgreSQL API. The single source of truth for
  authentication, workspaces, the financial ledger, voice intent extraction, the
  permission-controlled AI agent, invoices, documents, insights and audit logs.
- **`/frontend`** — Next.js 16 + TypeScript + Tailwind + Framer Motion public website
  and authenticated web application.

See [`docs/IMPLEMENTATION_REPORT.md`](./docs/IMPLEMENTATION_REPORT.md) for a full,
honest account of what is complete, tested, or blocked, and
[`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for production deployment steps.

## Quick start (local development)

```bash
# 1. Start local infrastructure (Postgres, Redis, MinIO)
cd infrastructure/deployment
docker compose up -d

# 2. Backend
cd ../../backend
cp .env.example .env   # fill in real values
npm install
npx prisma migrate dev
npm run start:dev

# 3. Frontend
cd ../frontend
cp .env.example .env.local
npm install
npm run dev
```

Backend runs at `http://localhost:4000`, frontend at `http://localhost:3000`.

## Architecture rules (non-negotiable)

- Frontend never accesses the database or holds AI provider credentials.
- All financial math uses exact BigInt minor-unit arithmetic — never floating point.
- Every workspace-scoped request is re-validated server-side for membership and role.
- The AI agent never posts a transaction or sends a message without explicit user
  approval, and never operates on a permission the user hasn't actively granted.
- Production starts with zero demo data.
