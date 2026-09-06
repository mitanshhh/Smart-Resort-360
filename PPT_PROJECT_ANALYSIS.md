  # Smart Resort 360 — PPT-Ready Project Analysis

  ## 1. Proposed solution

  ### One-line proposal

  **Smart Resort 360 is a QR-first resort operations platform that connects a guest’s mobile concierge, staff service queues, and an administrator’s revenue, staffing, and inventory dashboards in one workflow.**

  ### The problem

  Resort service is commonly fragmented: guests call the front desk, staff receive requests through separate channels, and managers make pricing and resource decisions from delayed reports. This creates three practical problems:

  1. Guests wait to request simple services and cannot easily see progress.
  2. Housekeeping, maintenance, restaurant, and front desk teams have incomplete or delayed work queues.
  3. Managers lack one place to turn occupancy, stays, stock, and service demand into operational decisions.

  ### How the solution works

  | User | What they use | Result |
  |---|---|---|
  | Guest | Room QR link, OTP journey, mobile PWA, forms and AI concierge | Requests housekeeping, maintenance, dining, reception, spa, or transport without installing an app. |
  | Staff | Department-filtered task board | Sees the right requests and moves them from pending to accepted, in progress, and completed. |
  | Admin | Operations, revenue, schedule, inventory, bookings, rooms, sessions, and audit views | Monitors the resort and applies recommended rates, shift assignments, and inventory actions. |

  ### Why it addresses the problem

  - **Faster request capture:** a request is stored immediately as a service ticket rather than relying on a phone call or manual note.
  - **Direct departmental visibility:** ticket type determines the staff queue—housekeeping, maintenance, restaurant, or front desk.
  - **Closed-loop service:** both guest and staff views can retrieve the ticket status.
  - **Decision support:** the backend combines room/stay data with rule-based demand, staffing, and stock calculations to produce recommendations.
  - **Lower onboarding friction:** the guest experience is a responsive PWA opened from a room QR code; no app-store installation is needed.

  ---

  ## 2. Operating flowchart — start to finish

  Use this as the diagram on a single PPT slide. Green boxes are user-facing; blue boxes are platform actions.

  ```mermaid
  flowchart TD
      A([Guest arrives in room]) --> B[Scan room QR]
      B --> C[Resolve room and active stay]
      C --> D[Verify OTP]
      D --> E[Create guest session]
      E --> F[Open guest PWA]
      F --> G{Choose an action}
      G --> H[Use AI concierge]
      G --> I[Submit service form]
      G --> J[View stay, room and request status]
      H --> K[LLM identifies supported service intent]
      K --> L[Validated tool call creates service ticket]
      I --> L
      L --> M[Ticket saved in PostgreSQL]
      M --> N[Department task queue]
      N --> O[Staff accepts and updates status]
      O --> P[Guest sees current status]
      P --> Q([Service completed])

      R[Admin opens dashboard] --> S[Revenue, staffing and inventory engines]
      S --> T[Recommendation / alert]
      T --> U[Admin applies action]
      U --> M
  ```

  **Presenter narration (20 seconds):** “A guest scans the QR code, verifies the stay, and opens the concierge in a browser. A typed request or an AI tool call becomes a structured ticket, reaches the relevant staff queue, and is updated until completion. In parallel, managers use the same operating data to review pricing, staffing, and inventory recommendations.”

  ---

  ## 3. Architecture diagram

  ```mermaid
  flowchart TB
    subgraph Users[Users and devices]
      G[Guest mobile browser / PWA]
      S[Staff tablet or browser]
      A[Admin browser]
    end

    subgraph Frontend[Presentation layer]
      N[Next.js 14 + TypeScript]
      UI[Tailwind CSS + Radix UI components]
    end

    subgraph API[Application layer]
      F[FastAPI REST API]
      Auth[Login, OTP and session routes]
      Ops[Guest, staff, admin and journey routes]
      Chat[AI chat route + tool executor]
      Intel[Revenue, staffing and inventory engines]
    end

    subgraph Data[Data and integrations]
      DB[(PostgreSQL via SQLModel)]
      R[(Redis container — available for cache/rate limiting integration)]
      LLM[Groq LLM API]
    end

    G --> N
    S --> N
    A --> N
    N --> UI
    N -->|REST / JSON| F
    F --> Auth
    F --> Ops
    F --> Chat
    F --> Intel
    Auth --> DB
    Ops --> DB
    Chat -->|tool-call request| LLM
    Chat -->|validated ticket write| DB
    Intel --> DB
    F -. optional cache / rate limiting .-> R
  ```

  ### Key component interactions

  - **Frontend:** Next.js pages provide separate guest, staff, and admin experiences; the PWA service worker enables installability/offline shell behaviour.
  - **Backend:** FastAPI exposes REST endpoints for authentication, service requests, chat, admin data, revenue, and staff schedule management.
  - **Data layer:** PostgreSQL stores rooms, guests, stays, sessions, requests, conversations, inventory, rate snapshots, and audit information.
  - **AI layer:** Groq-backed chat uses an allow-listed tool layer. The model can request a service action, but the server creates the ticket—rather than letting the model access the database directly.
  - **Intelligence layer:** Python modules calculate suggested pricing, stock status/reorder quantities, and a weekly scheduling view from persisted resort data.

  ---

  ## 4. Innovation and unique functionality

  ### What sets it apart

  1. **Action-oriented concierge, not only a chatbot.** The AI assistant turns supported guest intents—such as towels, AC repair, room service, spa, transport, or front-desk help—into structured, trackable service records.
  2. **One operational data loop.** The same stay and room data feeds guest service, staff handling, executive views, revenue projections, inventory alerts, and schedule planning.
  3. **QR-to-browser journey.** Guests access the service layer through a room QR code and browser-based PWA, avoiding an app installation barrier.
  4. **Explainable, bounded pricing logic.** The revenue module calculates a weighted demand score using occupancy, weekend, seasonality, booking velocity proxy, and lead-time proxy. Prices are rounded and constrained by room-type floors and ceilings.
  5. **Hospitality-focused operations models.** The platform translates service realities into actions: stock days remaining and reorder signals, 7-day staff grid generation, and coverage health around the check-in peak.
  6. **Human control remains central.** Recommended rates and schedule actions are exposed for review and application; the platform assists operators rather than silently changing the property.

  ### Novel combination to state in the pitch

  “The innovation is the closed operational loop: a guest’s natural-language request becomes a staff task, the task updates the guest journey, and the operating data informs management decisions—all inside one resort-specific system.”

  ---

  ## 5. Technical details

  ### Frameworks, libraries, and technologies actually present in the project

  | Layer | Technologies |
  |---|---|
  | Web app | Next.js 14, React 18, TypeScript 5, App Router |
  | UI / PWA | Tailwind CSS, Radix UI, Lucide icons, `next-pwa`, QR scanner/generator packages |
  | API | Python, FastAPI, Uvicorn, Pydantic |
  | Persistence | PostgreSQL 15, SQLModel / SQLAlchemy, Alembic |
  | AI | Groq SDK and configured Groq LLM integration with server-side tool execution |
  | Infrastructure | Docker Compose; PostgreSQL, Redis, backend and frontend containers |
  | Security building blocks | HTTP-only cookies, bcrypt password hashing, role enum, session records, CORS configuration |

  ### Implemented analytics logic

  | Engine | Inputs | Output / action |
  |---|---|---|
  | Revenue engine | Current stays/occupancy, day of week, month, room type/base rate | Demand score, monthly projections, ADR/RevPAR estimates, per-room-type recommendation, apply-rate endpoint, historical rate snapshot |
  | Inventory engine | Inventory quantity, threshold, unit cost, active guest count | Days remaining, critical/low stock flag, suggested order quantity/cost, restock and purchase-order workflows |
  | Staff scheduling | Staff roster, stay count and expected arrivals | Seven-day schedule grid, next-day coverage health, one-click auto-assignment view |
  | Concierge | Authenticated stay, current requests, user message | Contextual reply plus one or more allow-listed service-ticket actions |

  ### Development and deployment setup

  **Development:** Docker Compose starts four services: frontend on port 3000, FastAPI backend on port 8000, PostgreSQL on 5432, and Redis on 6379. The backend seeds demo data at startup.

  **Recommended pilot deployment:**

  ```text
  Guest/staff/admin browsers
            │ HTTPS
    CDN / Next.js frontend
            │ REST
    Containerised FastAPI service ── Groq API
            │
  Managed PostgreSQL ── Redis (when cache/rate limiting is enabled)
  ```

  For a single-property pilot, deploy the Next.js frontend to a managed web host and the FastAPI API as a container service near a managed PostgreSQL database. Keep credentials in a secret manager, run Alembic migrations in CI/CD, take automated backups, and add monitoring/alerts.

  ### Rough operating cost — planning estimate

  These are **illustrative monthly estimates for a 50–150 room pilot**, not vendor quotations. They exclude GST/taxes, SMS/OTP charges, PMS/POS integration fees, custom domain, implementation labour, and support.

  | Cost item | Pilot estimate / month | Notes |
  |---|---:|---|
  | Frontend hosting / CDN | ₹0–₹2,000 | Free tier for demo; paid team plan for a commercial pilot. Vercel lists Pro at US$20/user/month plus usage. |
  | API container hosting | ₹2,000–₹8,000 | One small always-on FastAPI instance; add replicas for resilience. |
  | Managed PostgreSQL + backups | ₹2,000–₹8,000 | Size depends on retention, traffic and availability. |
  | Redis / cache | ₹0–₹2,000 | Optional for current code path; needed once distributed rate limits/caching are enabled. |
  | LLM inference | ₹1,000–₹10,000 | Depends primarily on chats, prompt size and model selection; set usage caps. |
  | Monitoring, storage, email/SMS | ₹1,000–₹8,000 | SMS may become the dominant variable cost if OTP volumes are high. |
  | **Indicative total** | **₹6,000–₹38,000/month** | Use a 20–30% contingency for traffic and integration growth. |

  For context, Vercel currently lists a $0 Hobby tier and a $20/month Pro tier before taxes; its Pro plan includes usage credit. [Vercel pricing](https://vercel.com/pricing)

  ### Production hardening to state honestly

  The current repository is a strong hackathon/demo implementation. Before claiming a production launch, prioritise:

  1. Replace the fixed demo OTP and `dummy_session_token` scheme with an OTP provider, signed/opaque random tokens, expiry, revocation checks, secure-cookie enforcement, and no session token exposure to browser storage.
  2. Enforce backend RBAC on every protected endpoint; some current staff/admin routes are demo-friendly rather than fully access-controlled.
  3. Remove automatic demo provisioning/fallback access paths and enforce guest-to-stay authorization strictly.
  4. Connect Redis to actual distributed rate-limiting/session/cache code; it is provisioned in Docker but not yet used by the application code.
  5. Replace seeded/default assumptions in forecasts with historical bookings, actual staff rosters, supplier lead times, and measured model evaluation.
  6. Add audit events consistently for admin and AI actions, secrets management, HTTPS, database backups, observability, and automated security tests.

  ---

  ## 6. Existing solutions and comparison

  ### Market context

  Established products frequently excel in one primary category: property management, revenue management, guest engagement, or staff task management. Smart Resort 360 is designed as a lightweight orchestration layer focused on connecting those workflows for a resort pilot—not as a replacement for a mature enterprise PMS on day one.

  | Category / example | Typical strength | Smart Resort 360 distinction | Important limitation today |
  |---|---|---|---|
  | Enterprise PMS — Oracle OPERA Cloud | Broad PMS, reservations, rooms, front office, integrations, compliance and multi-property operations | Adds a QR-first guest PWA and task-to-intelligence journey tailored for a hackathon/pilot | It does not match a mature PMS’s ecosystem, compliance depth, payment stack, or integrations. Target integration, not replacement. |
  | Revenue management — Duetto | Specialist dynamic-demand and revenue strategy platform | Brings explainable rate recommendations next to guest service, staff, and inventory workflow | Current revenue engine is rule-based/projection-led; it needs real booking history, experimentation and accuracy monitoring before commercial revenue claims. |
  | Standalone guest-concierge / messaging apps | Digital guest journey, messaging, upsells and service communication | AI can directly create service tickets and show progress in the same application | Needs live PMS/POS/CRM integrations and production authentication to compete commercially. |
  | Standalone task-management tools | Departmental task handling and staff accountability | Service tasks originate directly from a verified guest journey and can inform managerial dashboards | Auto-assignment and SLA enforcement need deeper implementation and real-time events. |

  Oracle describes OPERA Cloud as a cloud PMS covering areas including rooms, front office, housekeeping, maintenance, revenue, reporting, and mobile guest experience. [Oracle OPERA Cloud](https://www.oracle.com/hospitality/hotel-property-management/hotel-pms-software/) Duetto positions its product as a hotel revenue strategy platform for responding to dynamic demand. [Duetto](https://www.duettocloud.com/en/home-test)

  ### Competitive-positioning sentence

  “Smart Resort 360 complements the PMS rather than trying to replace it: it is a guest-to-operations intelligence layer that turns real-time service and occupancy signals into coordinated actions.”

  ---

  ## 7. Suggested 9-slide PPT structure

  1. **Title:** Smart Resort 360 — From Guest Request to Intelligent Resort Action.
  2. **Problem:** Fragmented guest service, staff coordination, and manager decisions.
  3. **Proposed Solution:** Three connected experiences—Guest, Staff, Admin.
  4. **Guest Journey:** Show the operating flowchart.
  5. **Architecture:** Show the layered architecture diagram.
  6. **Innovation:** AI tool calls, QR-PWA access, closed operational data loop, guardrailed recommendations.
  7. **Technical Details:** Stack and analytics engines.
  8. **Deployment and Cost:** Pilot architecture, ₹6k–₹38k monthly planning range, scale assumptions.
  9. **Comparison and Roadmap:** Position as a PMS-integrated orchestration layer; show production-hardening steps and future integrations.

  ## Short closing statement

  **Smart Resort 360 turns a guest request into a tracked operational action and turns operating data into a manager’s next decision—within one connected resort experience.**
