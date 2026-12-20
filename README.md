# FinSphere Voice

> **The voice-first financial operating system for Indian small businesses.**

---

## What is FinSphere Voice?

FinSphere Voice lets kirana shopkeepers, traders, and small business owners record every financial transaction by simply speaking — in Hindi, English, or Hinglish. No forms, no typing, no accounting degree required.

Say **"Ramesh ko 500 udhaar diya"** and within 2 seconds, the transaction is recorded, the customer's outstanding balance is updated, and your ledger reflects the change — all without touching a keyboard.

---

## The Problem

Over 60 million small businesses in India track their daily udhaar, sales, and expenses in physical notebooks or on WhatsApp. They lose thousands of rupees every month because:

- Notebooks get lost or damaged
- They forget who paid and who didn't
- Spreadsheets are too slow to use during busy hours
- Traditional accounting software is too complex and expensive

There is no tool designed for how Indian shopkeepers actually work — by speaking.

---

## The Solution

FinSphere Voice brings your finances to life through conversation:

| You say | FinSphere does |
|---|---|
| "Ramesh ko 500 udhaar diya" | Records ₹500 credit given to Ramesh, creates Ramesh as a customer if new |
| "Aaj 1500 ka maal becha" | Records ₹1500 sale for today |
| "Amit ne 300 wapas kiye" | Records ₹300 repayment received from Amit |
| "Suresh ko 423 ka maal diya, 400 diye baaki 23" | Records sale + ₹23 as pending udhaar |
| "Aaj kitna collection hua?" | Shows today's total collections |
| "Woh 252 nahi 268 tha" | Corrects the last transaction from ₹252 to ₹268 |

---

## Key Features

### 🎙️ Voice-First Transaction Recording
Speak naturally in Hindi, English, or Hinglish. The system understands:
- Credit given (udhaar)
- Repayments received
- Daily sales and income
- Business expenses
- Partial payments with pending balance
- Transaction corrections

### 👤 Smart Customer Management (Smart Udhari)
- Automatically creates a customer when you mention their name for the first time
- Fuzzy matching — if "Prem" and "Prem Bhai" both exist, asks you to confirm
- Tracks outstanding balance per customer with risk indicators (low / medium / high)
- Full repayment history and credit timeline

### 📊 Real Financial Intelligence
- Dashboard with total income, expenses, outstanding credit, and net cash flow
- Category-wise expense breakdown
- Customer-wise outstanding balances with animated charts
- All figures computed from your actual ledger — never estimated

### 🏪 Business & Family Workspaces
- Separate **Business workspace** for your shop or trade
- Separate **Family workspace** for household expenses
- Multi-workspace switching from a single account
- Role-based access: Owner, Admin, Staff, Member, Viewer

### 🔒 Built for Trust
- Every transaction has an audit trail — nothing is ever silently deleted
- Corrections create an audited reversal + new transaction, preserving full history
- Idempotency keys prevent duplicate entries if a voice command is retried
- The AI agent never commits a transaction without your approval

### 🤖 AI Voice Engine
- **STT**: Gnani Prisma v3.0 — Indian language specialist, Hinglish-aware
- **TTS**: Gnani Timbre v2.5 — speaks back confirmation in your language
- **NLP**: Deterministic rule-based extraction — auditable, no hallucinations
- Fallback: Browser Web Speech API works without any API key

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | Next.js 16, TypeScript, Tailwind CSS | Web application |
| **UI Motion** | Framer Motion | Animated voice orb, transitions |
| **State** | Zustand | Auth and workspace state |
| **Backend** | NestJS 10, TypeScript | REST API server |
| **Database** | PostgreSQL + Prisma ORM | Financial ledger, users, workspaces |
| **Hosting DB** | Supabase | Managed PostgreSQL |
| **Auth** | JWT + Argon2 + HttpOnly cookies | Secure sessions |
| **STT** | Gnani Prisma v3.0 | Speech-to-text, Indian languages |
| **TTS** | Gnani Timbre v2.5 | Text-to-speech, Hinglish voices |
| **Voice (fallback)** | Browser Web Speech API | Works without API key |
| **Security** | Helmet, CORS, rate limiting, Zod | Production hardening |

---

## Architecture

```
Browser (Next.js)
    │
    ├── Web Speech API (mic → text)
    │
    ▼
Backend API (NestJS)
    │
    ├── IntentExtractionService  ← rule-based Hinglish NLP
    ├── VoiceService             ← auto-create customer, auto-post
    ├── LedgerService            ← BigInt exact arithmetic
    ├── GnaniSttAdapter          ← Gnani Prisma v3.0
    └── GnaniTtsAdapter          ← Gnani Timbre v2.5
    │
    ▼
PostgreSQL (Supabase)
    └── Transactions, Customers, Workspaces, Audit Logs
```

**Financial rule:** All monetary amounts are stored as `BigInt` paise (1 rupee = 100 paise). Floating-point arithmetic is never used for money anywhere in the codebase.

---

## Quick Start (Local Development)

```bash
# 1. Clone the repository
git clone https://github.com/saransh-2504/FinSphere-Voice.git
cd FinSphere-Voice

# 2. Backend setup
cd backend
cp .env.example .env
# Fill in DATABASE_URL (Supabase), GNANI_API_KEY, JWT secrets
npm install
npx prisma migrate deploy
npm run start:dev

# 3. Frontend setup (new terminal)
cd ../frontend
cp .env.example .env.local
# Set NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
npm install
npm run dev
```

Backend runs at `http://localhost:4000`, frontend at `http://localhost:3000`.

### Required Environment Variables

**Backend (`backend/.env`)**

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Supabase PostgreSQL connection string (session pooler, port 5432) |
| `DIRECT_URL` | ✅ | Same as DATABASE_URL — used for Prisma migrations |
| `JWT_ACCESS_SECRET` | ✅ | Random string, min 32 chars |
| `JWT_REFRESH_SECRET` | ✅ | Different random string, min 32 chars |
| `COOKIE_SECRET` | ✅ | Random string for cookie signing |
| `GNANI_API_KEY` | ✅ | Gnani API key — get from [app.gnani.ai](https://app.gnani.ai) |
| `REDIS_URL` | Optional | Required only for background job queues |

**Frontend (`frontend/.env.local`)**

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | ✅ | `http://localhost:4000/api/v1` for local dev |

---

## Architecture Rules

- Frontend never accesses the database or holds AI provider credentials
- All financial math uses exact BigInt minor-unit arithmetic — never floating point
- Every workspace-scoped request is re-validated server-side for membership and role
- The AI agent never posts a transaction or sends a message without explicit user approval
- Production starts with zero demo data — every number shown comes from real user data

---

## Repository Structure

```
FinSphere-Voice/
├── backend/                  # NestJS API
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/         # JWT auth, sessions, password reset
│   │   │   ├── voice/        # STT, TTS, NLP, auto-post
│   │   │   ├── ledger/       # Transactions, corrections, reversals
│   │   │   ├── customers/    # Smart Udhari, balances
│   │   │   ├── workspaces/   # Business & Family workspaces
│   │   │   ├── insights/     # Dashboard, charts
│   │   │   ├── agent/        # Permission-controlled AI agent
│   │   │   └── ...
│   │   └── common/           # Money utils, interceptors, filters
│   └── prisma/               # Schema, migrations
│
├── frontend/                 # Next.js 16 app
│   ├── app/
│   │   ├── (auth)/           # Login, signup
│   │   ├── (app)/            # Dashboard, voice, ledger, customers...
│   │   └── onboarding/       # Workspace setup
│   ├── features/
│   │   └── voice/            # Voice orb, hooks, correction panel
│   └── components/           # UI, layout, marketing
│
└── docs/                     # Deployment guide, implementation report
```

---

## Roadmap

- [ ] WhatsApp-based transaction recording
- [ ] SMS/email reminders for overdue udhaar
- [ ] Invoice generation with GST support
- [ ] Multi-language TTS (Tamil, Telugu, Marathi)
- [ ] Offline-first PWA with sync
- [ ] Predictive cash flow insights

---

## License

UNLICENSED — All rights reserved. © 2026 FinSphere.
