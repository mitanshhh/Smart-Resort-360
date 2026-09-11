# 🌟 Smart Resort 360 — Next-Gen AI Digital Concierge & Operations Platform

[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon_DB-4169E1?style=for-the-badge&logo=postgresql)](https://neon.tech/)
[![Groq AI](https://img.shields.io/badge/Groq_AI-GPT--OSS--120B-f59e0b?style=for-the-badge&logo=openai)](https://groq.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python)](https://www.python.org/)

**Smart Resort 360** is an enterprise-grade, AI-powered luxury resort concierge and hospitality operations platform. Designed for 5-star resorts, hotel chains, and luxury retreats, it seamlessly connects guests, department staff, and resort administrators through QR-based room access, real-time service fulfillment, dynamic pricing intelligence, and a 24/7 AI Concierge powered by Groq LLM tool-calling.

---

## 🏗️ System Architecture

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                   FRONTEND LAYER                                       │
│                             Next.js 14 (App Router) + React 18                         │
│  ┌───────────────────────┐   ┌────────────────────────┐   ┌─────────────────────────┐  │
│  │   Guest PWA Portal    │   │  Staff Kanban Board    │   │     Admin Control       │  │
│  │ (QR / Room Code Access)│  │ (Housekeeping/Kitchen) │   │ (Analytics & Pricing)   │  │
│  └───────────┬───────────┘   └───────────┬────────────┘   └────────────┬────────────┘  │
└──────────────┼───────────────────────────┼─────────────────────────────┼────────────────┘
               │                           │                             │
               └───────────────────────────┼─────────────────────────────┘
                                           │ HTTP / REST APIs
┌──────────────────────────────────────────▼─────────────────────────────────────────────┐
│                                   BACKEND LAYER                                        │
│                           FastAPI (Python 3.12) + SQLModel                             │
│  ┌────────────────────────┐   ┌────────────────────────┐   ┌────────────────────────┐  │
│  │ Auth & Stay Isolation  │   │ AI Concierge Engine    │   │ Revenue & Dynamic Rate │  │
│  │ (Session / Room Guard) │   │ (Groq LLM + Tool Call) │   │ (Demand Intelligence)  │  │
│  └───────────┬────────────┘   └───────────┬────────────┘   └───────────┬────────────┘  │
└──────────────┼───────────────────────────┼─────────────────────────────┼────────────────┘
               │                           │                             │
       SQLModel│                           │ API Calls                   │ PostgreSQL
┌──────────────▼──────────┐     ┌──────────▼─────────────┐     ┌─────────▼──────────────┐
│  Neon Cloud PostgreSQL  │     │      Groq AI LLM       │     │ Redis / In-Memory     │
│ (24 Unified Snake Tables)│    │ (openai/gpt-oss-120b)  │     │  (Session & Caching)   │
└─────────────────────────┘     └────────────────────────┘     └────────────────────────┘
```

---

## ✨ Key Features

### 🛎️ 1. 24/7 Luxury AI Concierge (`Groq LLM` Powered)
- **Natural Language Service Requests**: Guests can request towels, report AC issues, order food, or book spa sessions in plain text (e.g. *"My shower is clogged and I need 2 extra towels"*).
- **Native Tool Calling**: Automatically parses multi-intent requests and dispatches separate tickets to Housekeeping, Maintenance, In-Room Dining, Spa, or Front Desk.
- **5-Star Luxury Tone**: Responds with warm, polite resort concierge dialogue while emitting real-time visual status tracking badges.
- **Resort Activity & Experience Bookings**: Instantly book Catamaran Cruises, Beachside Candlelight Dinners, Jet Ski Safaris, or Private Cabanas billed directly to the guest folio.

### 📱 2. Guest Mobile PWA Experience
- **Instant QR Room Access**: Scan room QR code or enter room number (`/r/101`, `/r/102`) for passwordless access.
- **Strict Stay & Session Isolation**: Multi-guest privacy architecture guarantees that guest accounts and chat histories are isolated per room stay.
- **Interactive In-Room Dining Menu**: Complete food & beverage catalog with portion sizes, preparation times, dietary tags (Veg, Non-Veg, Vegan, Gluten-Free), and allergen alerts.
- **Travel & Transportation Desk**: Book airport shuttles, luxury SUVs, island tours, and beach buggies.
- **Floating AI Assistant & Live Toast Alerts**: Floating gold aura chatbot trigger and real-time push notifications on request status updates.

### 🧹 3. Staff Multi-Department Operations Board
- **Role-Based Views**: Dedicated interfaces for Housekeeping, Maintenance, Restaurant/Chef, Front Desk, and Spa.
- **Real-Time Kanban Board**: Drag-and-drop or one-click status transitions (`Pending` ➔ `Accepted` ➔ `In Progress` ➔ `Completed`).
- **Kitchen & Culinary Dispatch**: Specialized Chef portal for acknowledging orders, tracking prep timers, and managing inventory.

### 📊 4. Admin Control & Revenue Intelligence
- **Dynamic Pricing Engine**: Automated daily room rate recommendations based on occupancy percentage and historical demand scores.
- **Room & Booking Management**: Real-time room occupancy grid, floor plans, and QR code generator.
- **F&B & Inventory Optimization**: Track raw material stock levels, reorder thresholds, unit costs, and automated purchase orders.
- **Audit Logs & Security**: Comprehensive action history tracking for administrative compliance.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
|:---|:---|:---|
| **Frontend Framework** | **Next.js 14** | React 18 App Router with Server & Client Components |
| **Language** | **TypeScript 5** | Strict type safety across UI components and API types |
| **Styling** | **Tailwind CSS 3** | Custom design system with glassmorphism & HSL gold theme |
| **Backend API** | **FastAPI** | High-performance Python 3.12 REST framework |
| **ORM & Database** | **SQLModel / SQLAlchemy** | Type-safe ORM connecting to **Neon Cloud PostgreSQL** |
| **AI LLM Engine** | **Groq API** | Powered by `openai/gpt-oss-120b` with native tool calling |
| **Iconography & UI** | **Lucide React** | Modern, sleek micro-animations and status indicators |

---

## 🚀 Quick Start & Setup Guide

### 1. Prerequisites
- **Node.js 18+** & **npm** / **pnpm**
- **Python 3.12+**
- **Neon Cloud PostgreSQL Connection String** (or local PostgreSQL)

### 2. Repository Clone & Environment Setup
```bash
# Clone the repository
git clone https://github.com/mitanshhh/Smart-Resort-360.git
cd Smart-Resort-360

# Configure root environment variables (.env)
DATABASE_URL="postgresql://neondb_owner:...@ep-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
GROQ_API_KEY="gsk_your_groq_api_key"
GROQ_MODEL="openai/gpt-oss-120b"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Backend Setup (FastAPI)
```bash
cd backend

# Create & activate virtual environment
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database table initialization & seed script
python scripts/seed.py

# Start FastAPI server
python -m uvicorn app.main:app --reload --port 8000
```
Backend will run at: `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`)

### 4. Frontend Setup (Next.js)
```bash
cd ../frontend

# Install dependencies
npm install

# Start Next.js development server
npm run dev
```
Frontend will run at: `http://localhost:3000`

---

## 🔑 Demo Access & Credentials

### Staff & Admin Logins (`/admin` / `/staff`)
| Role | Email | Password | Access Area |
|:---|:---|:---|:---|
| **Super Admin** | `admin@resort.demo` | `demo123` | Analytics, Pricing, Rooms, Staff |
| **Front Desk** | `frontdesk@resort.demo` | `demo123` | Reception, Guest Stays, Transport |
| **Housekeeping** | `housekeeping@resort.demo` | `demo123` | Cleaning & Towel Requests |
| **Maintenance** | `maintenance@resort.demo` | `demo123` | AC, Plumbing, Electrical Repairs |
| **Restaurant / Chef** | `restaurant@resort.demo` | `demo123` | In-Room Dining & Kitchen Board |

### Guest Portal Access (`/guest` or `/r/[roomCode]`)
- **Room 101 (Alex Rivera)**: `http://localhost:3000/guest?room=101`
- **Room 102 (Priya Sharma)**: `http://localhost:3000/guest?room=102`
- **Room Scanner**: `http://localhost:3000/r/scan`

---

## 🛡️ Database Schema & Isolation

The backend utilizes **24 unified `snake_case` PostgreSQL tables** managed dynamically by SQLModel:

`users` • `staff_profiles` • `guests` • `rooms` • `bookings` • `stays` • `guest_sessions` • `service_requests` • `chat_conversations` • `chat_messages` • `resort_settings` • `inventory_items` • `purchase_orders` • `staff_shift_schedules` • `revenue_rate_snapshots` • `resort_features` • `menu_items` • `menu_change_requests` • `guest_bills` • `guest_feedbacks` • `audit_logs` • `user_sessions` • `model_training_logs` • `alembic_version`

### Guest Session & Privacy Architecture
- **URL Parameter & Header Priority**: Query parameters (`roomCode=102`) take explicit precedence over cached cookies to allow seamless room switching without cross-account contamination.
- **Chat History Isolation**: Queries strictly enforce `ChatConversation.stayId == stay.id` to prevent guest chat leakage.

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<p align="center">
  Developed with ❤️ for <strong>Smart Resort 360</strong>.
</p>estaurant | restaurant@resort.demo | demo123 |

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
