# Smart Resort 360 — Digital Concierge Platform

A production-ready resort digital concierge platform with QR-based room access, guest sessions, PWA, AI chatbot, service requests, and comprehensive admin/staff dashboards.

## 🏗️ Architecture Overview

`
┌─────────────────────────────────────────────────────────────────┐
│                        Next.js 14 App Router                      │
├─────────────────────────────────────────────────────────────────┤
│  Frontend                    │  Backend (Route Handlers)         │
│  ├── Guest PWA (Mobile)      │  ├── Auth & Sessions             │
│  ├── Staff Dashboard         │  ├── Rooms & QR Codes            │
│  └── Admin Dashboard         │  ├── Bookings & Stays            │
│                              │  ├── Service Requests            │
│                              │  ├── AI Chat & Tools             │
│                              │  └── Audit Logging               │
├─────────────────────────────────────────────────────────────────┤
│  Database (PostgreSQL + Prisma)  │  Infrastructure               │
│  ├── Users, Roles, Staff        │  ├── Docker Compose           │
│  ├── Guests, Bookings, Stays    │  ├── Redis (Rate Limiting)    │
│  ├── Rooms, QR Codes            │  ├── PWA (Service Worker)     │
│  ├── Sessions (Hashed Tokens)   │  └── AI Provider Abstraction  │
│  ├── Service Requests           │                                │
│  ├── Chat Conversations         │                                │
│  └── Audit Logs                 │                                │
└─────────────────────────────────────────────────────────────────┘
`

## 🔐 Security Model (Critical)

**QR ≠ Authentication** — The QR code only identifies the room. Every guest must verify via OTP to create a temporary session. Sessions are:
- Stored as SHA-256 hashes (never plaintext)
- HTTP-only, Secure, SameSite=Lax cookies
- Revoked atomically on checkout
- Validated server-side on every request

**No localStorage auth. No permanent tokens. No client-side revocation.**

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Docker Desktop
- pnpm (recommended)

### Setup
`ash
# 1. Install dependencies
pnpm install

# 2. Start infrastructure
docker compose up -d

# 3. Configure environment
cp .env.example .env
# Edit .env with your values

# 4. Setup database
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 5. Start development
pnpm dev
`

Visit http://localhost:3000

## 📁 Project Structure

`
smart-resort-360/
├── doc/                    # Documentation
│   ├── PLAN.md            # Implementation plan
│   ├── TECHSTACK.md       # Technology decisions
│   ├── ARCHITECTURE.md    # System architecture
│   ├── SECURITY.md        # Security model
│   ├── API.md             # API documentation
│   ├── DEPLOYMENT.md      # Deployment guide
│   └── TODO.md            # Task checklist
├── prisma/
│   ├── schema.prisma      # Database schema
│   └── seed.ts            # Demo data
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── (auth)/        # Auth routes
│   │   ├── (guest)/       # Guest PWA
│   │   ├── (staff)/       # Staff dashboard
│   │   ├── (admin)/       # Admin dashboard
│   │   ├── api/           # API routes
│   │   └── r/[roomCode]/  # Public QR resolution
│   ├── components/        # React components
│   ├── lib/               # Core libraries
│   ├── hooks/             # React hooks
│   └── types/             # TypeScript types
├── public/                # Static assets
├── tests/                 # Test files
├── docker-compose.yml
├── .env.example
└── package.json
`

## 🛠️ Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 3 + shadcn/ui |
| Database | PostgreSQL 15 + Prisma ORM |
| Auth | Custom (HTTP-only cookies, SHA-256) |
| QR Codes | qrcode (npm) |
| AI | OpenAI Responses API + Mock Provider |
| Rate Limiting | Redis (ioredis) + In-memory fallback |
| Validation | Zod |
| Testing | Vitest + Playwright |
| Containerization | Docker Compose |

## 📋 Key Features

### Guest Experience
- **QR Check-in**: Scan room QR → OTP verification → Instant access
- **PWA**: Installable, offline-capable, mobile-first
- **AI Concierge**: Chat with tool-calling for services, info, requests
- **Service Requests**: Housekeeping, maintenance, room service, etc.
- **Real-time Updates**: Request status, staff assignment

### Staff Operations
- **Role-based Dashboards**: Housekeeping, Maintenance, Restaurant, Front Desk
- **Request Management**: Accept, progress, complete with timestamps
- **Mobile-responsive**: Works on tablets in hallways

### Admin Control
- **Room Management**: Create, edit, QR generation/download/regeneration
- **Guest Management**: Bookings, check-in/out, session revocation
- **Analytics**: Occupancy, active sessions, request volumes
- **Audit Trail**: Complete action history

### Security & Compliance
- **Session Isolation**: Guests only access own stay data
- **RBAC**: 7 roles with granular permissions
- **Rate Limiting**: Per-endpoint, per-user, per-IP
- **Audit Logging**: All sensitive actions recorded
- **Prompt Injection Defense**: AI tools validated server-side

## 🧪 Testing

`ash
# Unit & Integration
pnpm test

# E2E (Playwright)
pnpm test:e2e

# Type checking
pnpm typecheck

# Linting
pnpm lint
`

## 📦 Deployment

### Vercel + Supabase/Neon + Upstash (All Free Tiers)
1. Push to GitHub
2. Import in Vercel
3. Add PostgreSQL (Supabase/Neon) → DATABASE_URL
4. Add Redis (Upstash) → REDIS_URL
5. Configure all env vars from .env.example
6. Deploy

### Docker (Self-hosted)
`ash
docker compose -f docker-compose.prod.yml up -d
`

See [doc/DEPLOYMENT.md](doc/DEPLOYMENT.md) for complete guide.

## 🔑 Demo Credentials (After Seeding)

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@resort.demo | demo123 |
| Front Desk | frontdesk@resort.demo | demo123 |
| Housekeeping | housekeeping@resort.demo | demo123 |
| Maintenance | maintenance@resort.demo | demo123 |
| Restaurant | restaurant@resort.demo | demo123 |

**Guest Access**: Scan any room QR → Enter phone → OTP: 123456 (dev mode)

## 📚 Documentation

- [Implementation Plan](doc/PLAN.md)
- [Technology Stack](doc/TECHSTACK.md)
- [Architecture](doc/ARCHITECTURE.md)
- [Security Model](doc/SECURITY.md)
- [API Reference](doc/API.md)
- [Deployment Guide](doc/DEPLOYMENT.md)
- [Task Checklist](doc/TODO.md)

## 🤝 Contributing

1. Read [PLAN.md](doc/PLAN.md) for architecture
2. Follow [SECURITY.md](doc/SECURITY.md) principles
3. Write tests for new features
4. Ensure pnpm typecheck && pnpm lint && pnpm test pass

## 📄 License

MIT License - see LICENSE file

## ⚠️ Important Notes

- **Free-first**: All external services have local/mock alternatives
- **No vendor lock-in**: AI, OTP, Email, Storage, Payment behind interfaces
- **Production-ready**: Not a prototype — includes auth, RBAC, audit, rate limiting
- **Security audited**: Session revocation, data isolation, prompt injection tested
