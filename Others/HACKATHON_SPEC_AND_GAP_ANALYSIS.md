# Smart Resort 360 — Hackathon Problem Statement & Gap Analysis

## 🎯 1. Hackathon Problem Statement & Challenge Summary

### Title
**Smart Resort 360 — AI-Powered Resort Operations, Guest Experience & Revenue Intelligence**

### Problem Statement
Modern resorts need to balance three interconnected priorities:
1. **Efficient Operations**
2. **Exceptional Guest Experiences**
3. **Sustainable Revenue Growth**

Information related to room occupancy, staff availability, maintenance, inventory, guest requests, preferences, pricing, and feedback is often spread across disconnected systems and siloed processes. This makes it difficult for resort managers to:
- Obtain a real-time 360° understanding of operations
- Anticipate problems before they impact guests
- Personalize guest services effectively
- Allocate labor and inventory resources efficiently
- Make timely, data-backed revenue and pricing decisions

### Hackathon Goal & Core Mandate
> **"The solution should go beyond simply displaying data. It should demonstrate how AI, analytics, or intelligent automation can convert resort data into actionable recommendations, predictions, alerts, or automated workflows."**

---

## 📊 2. Current Accomplishments vs. Hackathon Requirements

| Focus Area | Current Implementation Status | Current Assets | Priority in Plan |
| :--- | :--- | :--- | :---: |
| **AI Concierge & Digital Guest PWA** | **90% Completed** | Multi-provider (`groq-provider.ts`, `openai-provider.ts`, `mock-provider.ts`), tool calling (housekeeping, maintenance, room service, dining, reception), QR resolution & OTP auth. | Active & Strong |
| **Service Request Operations** | **80% Completed** | Staff Kanban board (`KanbanBoard.tsx`), department dispatch (Housekeeping, Maintenance, Front Desk, Restaurant). | Active & Strong |
| **Core Architecture & Admin Security** | **70% Completed** | Next.js 14, PWA installable, QR access (`/r/[code]`), OTP verification, secure session tokens, audit logs. | Active & Strong |
| **Revenue Intelligence & Dynamic Pricing** | **10% Completed** | Static room prices; no demand-based pricing engine, RevPAR/ADR charts, or AI rate recommendations. | **PHASE 1 (TOP PRIORITY)** |
| **Intelligent Staff Scheduling & Labor Forecaster** | **20% Completed** | Staff profiles exist, but scheduling and workload prediction are completely manual. | **PHASE 1 (CORE)** |
| **F&B Inventory & Monthly Restocking Optimization** | **5% Completed** | No F&B inventory tracking, monthly consumption forecasting, safety stock, or shelf-life expiry alerts. | **PHASE 1 (CORE)** |
| **Predictive Maintenance (Sensor / MTBF Telemetry)** | **Parked / Aside** | Unrealistic for normal resorts to possess IoT sensor telemetry, vibration logs, or manufacturer MTBF curves. | **Parked Aside** |
| **Guest Sentiment Analysis** | **Parked / On Hold** | Micro-feedback collection and sentiment scoring. | **Parked on Hold** |

---

## 🔍 3. The 3 Core Pillars of Phase 1: Models & Architecture

### Pillar 1: AI Revenue Intelligence & Dynamic Room Pricing
- **Objective**: Maximize resort **RevPAR** (Revenue Per Available Room) by dynamically adjusting nightly room rates for upcoming dates based on real booking data.
- **Model**: **Hybrid Econometric-Demand Elasticity Model with Machine Learning Parameters**:
  - **Demand Score Formulation**:
    $$\text{DemandScore}(t) = w_1 \cdot \text{OccupancyRate}(t) + w_2 \cdot \text{BookingVelocity}(t) + w_3 \cdot \text{LeadTimePacing}(t) + w_4 \cdot \text{DayOfWeekMultiplier}(t) + w_5 \cdot \text{SeasonalityIndex}(t)$$
  - **Dynamic Price Calculation**:
    $$\text{RecommendedPrice}(t) = \text{BasePrice} \times \left(1 + \epsilon \cdot (\text{DemandScore}(t) - \text{BaselineDemand})\right)$$
  - **Safety Guardrails**: Hard minimum profitability floor (₹2,999) and luxury ceiling (₹45,000) to prevent unintended price swings.
  - **Key Metrics**: **ADR** (Average Daily Rate), **RevPAR** ($\text{ADR} \times \text{Occupancy}$), and Projected Monthly Revenue Gain.
  - **AI Natural Language Reasoning**: Explains *why* rates are adjusted (e.g., *"Weekend occupancy pacing at 88% (+14% above baseline). Increasing Deluxe room rate by ₹1,200 captures an estimated +₹48,000 RevPAR lift without reducing conversion rate"*).
  - **Actionable Workflow**: 1-Click **"Apply AI Dynamic Pricing"** updating database room base prices.

---

### Pillar 2: Intelligent Staff Scheduling & Labor Forecaster
- **Objective**: Eliminate manual shift guesswork and replace it with an **Occupancy-Driven Labor Forecaster** grounded strictly in resort PMS data (Confirmed Check-ins, Check-outs, Stayovers).
- **Model**: **Activity-Based Labor Demand Synthesis (M/M/c Hospitality Workload Model)**:
  - **Housekeeping Labor Demand**:
    $$\text{RequiredHours}_{\text{HK}} = (\text{Departures/Checkouts} \times 45\text{ mins}) + (\text{Stayovers} \times 20\text{ mins}) + (\text{DeepCleans} \times 90\text{ mins})$$
  - **Front Desk Labor Demand (Check-in Curve)**:
    - Analyzes check-in arrival distribution curves where 65% of arrivals occur between **2:00 PM and 6:00 PM**.
    - Calculates required front desk agents per hour to keep check-in queue times under 3 minutes (1 desk agent per 12 arrivals/hr).
  - **Shift Balancing & Cost Alerts**:
    - **Understaffing Risk**: Alerts when required shift hours exceed scheduled capacity by $>15\%$, preventing dirty room delays and check-in bottlenecks.
    - **Overstaffing Payroll Waste**: Flags shifts with $>20\%$ surplus staff and computes estimated wasted payroll in ₹ (e.g. ₹8,500/day).
  - **Smart Task Dispatch**:
    - Automatically routes incoming guest requests to the staff member in that department with the lowest active ticket load.

---

### Pillar 3: F&B Inventory & Monthly Restocking Optimization
- **Objective**: Ensure the resort kitchen never runs out of crucial supplies during high-occupancy weekends while preventing perishable food spoilage and waste.
- **Model**: **Periodic Review Reorder Model with Batch Shelf-Life Expiry Tracking**:
  - **30-Day Consumable Demand Projection**:
    $$\text{ProjectedMonthlyDemand}_i = \sum_{d=1}^{30} \left(\text{ProjectedGuests}(d) \times \text{ConsumptionRatePerGuest}_i\right)$$
  - **Economic Reorder Quantity (EOQ) & Safety Stock**:
    - Calculates exact reorder points:
      $$\text{ROP}_i = (\text{DailyDemand}_i \times \text{LeadTimeDays}_i) + \text{SafetyStock}_i$$
    - Guarantees $98\%$ service availability without capital lockup in excess stock.
  - **Shelf-Life & Spoilage Prevention Engine (Grounded in Resort Batch Data)**:
    - Tracks item expiration dates, batch sizes, and current stock.
    - Computes **Days of Inventory Remaining (DIR)**:
      $$\text{DIR}_i = \frac{\text{CurrentStock}_i}{\text{ProjectedDailyConsumption}_i}$$
    - **Proactive Spoilage Alert**:
      If $\text{DIR}_i > \text{DaysToExpiry}_i$, system flags:
      *"Overstock Spoilage Warning: 40L of Whole Milk expires in 4 days, but projected consumption will only consume 18L. Estimated spoilage risk: ₹2,400. Action: Re-route 22L to breakfast bakery or run daily dessert special."*

---

## 🚀 4. Execution Plan (Phase 1 Focused)

1. **Revenue Intelligence Hub**:
   - `src/lib/ai/revenue-engine.ts`: Dynamic rate calculations, demand score, RevPAR/ADR.
   - `src/app/api/admin/revenue/route.ts` & `src/app/api/admin/revenue/apply/route.ts`.
   - `src/app/admin/revenue/page.tsx`: Executive revenue dashboard with interactive curves and 1-click apply.

2. **Staff Scheduling & Labor Forecaster**:
   - `src/lib/ai/staff-forecaster.ts`: Check-in curves (2 PM - 6 PM), housekeeping turnover minutes, shift capacity checks.
   - `src/app/api/admin/staff/schedule-forecast/route.ts`.
   - `src/app/admin/staff-schedule/page.tsx`: Shift demand vs. rostered staff calendar and over/understaffing alerts.

3. **F&B Inventory & Monthly Restocking Hub**:
   - `src/lib/ai/inventory-optimizer.ts`: 30-day consumable demand, EOQ, safety stock, and shelf-life expiry alerts.
   - `src/app/api/admin/inventory/route.ts` & `src/app/api/admin/inventory/restock/route.ts`.
   - `src/app/admin/inventory/page.tsx`: Inventory stock monitor, 30-day monthly replenishment planner, and shelf-life spoilage alerts.
