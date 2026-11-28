# ServiceFinder: Complete Architecture, Operational Protocols & Platform Specification

**Document Version**: 3.0.0 (Production Architecture & Operational Protocol Specification)  
**Status**: Pre-Production Master Specification  
**Target Market**: Cambodia (Phnom Penh Launch, expanding to Siem Reap & Sihanoukville)  
**Technology Stack (Pinned Versions)**:
- **Backend API**: NestJS `v11.0.1`, Prisma ORM `v5.22.0`, PostgreSQL 15, Redis 7, Socket.IO `v4.8.3`
- **Web Frontend**: Next.js `v16.2.6` (App Router), React `v19.2.3`, Tailwind CSS
- **Mobile Frontend**: Expo SDK `v58.0.0`, React Native `v0.88.0`, React `v19.3.0`
- **Integrations**: ABA PayWay (RSA-SHA512), Bakong KHQR (EMVCo), Telegram Bot API, Firebase Cloud Messaging

---

## 1. Executive Summary & Market-Tested Architecture

ServiceFinder is a multi-tenant on-demand marketplace connecting residential and commercial property owners with established trade companies and certified technicians. Unlike solitary gig platforms, it enforces a verified fleet model with escrow custody, offline state machines, and localized Cambodian payment rails.

### 1.1 Specification Status Tags
- **`[BUILT]`**: Implemented and verified in the current repository code.
- **`[SPEC-V3]`**: Newly specified operational protocol solving the real-world operational gaps (pricing changes, cash reality, zero-bid fallback, legal custody, and Telegram bridge).

---

## 2. In-Job Scope Changes & Diagnostic Fee Protocol [SPEC-V3]

The most common point of failure in home services is in-job price changes (e.g. technician arrives for an AC clean, discovers a burnt compressor capacitor, and verbally demands extra money).

```mermaid
flowchart TD
    TechArrives["Technician Arrives & Inspects Site"] --> InspectFindings{Inspection Outcome}
    
    InspectFindings -->|Matches Original Booking| StandardWork["Proceed with Original Scope"]
    
    InspectFindings -->|Requires Extra Parts / Labor| ScopeChange["Tech Submits In-App 'Scope Add-On'"]
    ScopeChange --> Breakdown["Itemize: Extra Labor ($) + Spare Parts ($) + Photos of Defect"]
    Breakdown --> CustDecision{Customer Decides in App}
    
    CustDecision -->|Customer Approves| EscrowUpdate["Delta Charged via KHQR / COD Buffer -> Work Begins"]
    CustDecision -->|Customer Declines| StopRepair["Repair Terminated -> Customer Pays Flat $10 Diagnostic Fee"]
    
    InspectFindings -->|No Repair Possible / Unfixable| DiagOnly["Customer Pays Flat $10 Diagnostic Fee -> Tech Released"]
```

### 2.1 The Mandatory Diagnostic Fee
- Every diagnostic service booking carries a guaranteed **\$10.00 Diagnostic / Call-Out Fee**.
- If the customer approves the repair quote, the \$10.00 diagnostic fee is **credited toward the total repair cost** (the customer does not pay twice).
- If the customer rejects the repair estimate or the issue is unfixable, the technician is guaranteed the \$10.00 fee to cover fuel, transit time, and inspection effort.

### 2.2 Digital "Scope Add-On" Approval Flow
1. **No Verbal Quotes**: Technicians are contractually barred from quoting verbal prices.
2. **In-App Add-On Request**:
   - Technician taps `Request Scope Add-On` inside `job/[id].tsx`.
   - Must upload: 1 photo of the defective component, itemized spare parts cost, and additional labor.
3. **Customer Dynamic Approval**:
   - Customer's app vibrates with a real-time modal: *"Technician has identified additional required repairs."*
   - Customer taps `Approve Add-On` (authorizing extra escrow hold or COD ledger addition) or `Decline Add-On` (closing job with the \$10 diagnostic fee).

---

## 3. Cash Management, COD Commission & Anti-Leakage [SPEC-V3]

Over 60% of home service transactions in Cambodia occur via cash on delivery (banknotes). Without a disciplined ledger, platforms bleed take-rate and face rampant off-platform collusion.

```
┌────────────────────────────────────────────────────────┐
│            Company Pre-Funded Operating Ledger         │
│  Current Buffer: $50.00 (Topped up via KHQR)          │
└───────────────────────────┬────────────────────────────┘
                            │
            Tech Completes $40.00 Cash Job
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│  NestJS Commission Executor:                           │
│  - Debits 10% Platform Take-Rate: -$4.00               │
│  - New Company Buffer Balance: $46.00                  │
│  - Tech collects full $40.00 cash directly from client │
└────────────────────────────────────────────────────────┘
```

### 3.1 Pre-Funded Operating Buffer (COD Commission Recovery)
- ServiceFinder **never touches physical banknotes**; the technician/company collects the physical cash.
- **Operating Buffer Rule**: To accept Cash on Delivery (COD) bookings, a company must maintain a pre-funded security buffer (minimum **\$30.00 USD**, topped up via KHQR).
- **Atomic Debit**: When a technician marks a \$50.00 cash job `COMPLETED`, NestJS executes an atomic Prisma transaction debiting **10% (\$5.00)** from the company's ledger balance.
- **Suspension Gate**: If a company's ledger drops below **-\$20.00 USD** for $> 48$ hours, their account is automatically suspended from receiving new booking dispatches until topped up.

### 3.2 Anti-Disintermediation & Leakage Defense
1. **In-App Communication Masking [BUILT / SPEC-V3]**:
   - The Socket.IO `ChatGateway` uses regex filters to block external phone numbers, Telegram `@handles`, and ABA account numbers prior to booking acceptance.
2. **The 7-Day Workmanship Shield [SPEC-V3]**:
   - Every invoice and tracking screen displays: *"Jobs taken off-platform void your 7-Day Workmanship Warranty and \$500 Property Protection Guarantee."*
3. **Mystery Shopper Auditing**:
   - Operations staff periodically post synthetic bookings. Any company offering a discount to take the job off-platform receives an immediate 30-day suspension and forfeit of deposit.

---

## 4. Zero-Bid Fallback & The Telegram Concierge Bridge [SPEC-V3]

In Cambodia, **Telegram is the de facto business operating system**. Relying solely on mobile push notifications leads to dropped jobs when background tasks are killed on budget Android devices.

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Gateway as NestJS API Gateway
    participant Push as Mobile Push / WebSockets
    participant Bot as ServiceFinder Telegram Bot
    actor Ops as Operations Concierge
    actor Partner as Partner Dispatchers

    Customer->>Gateway: Broadcasts Instant Request (T=0m)
    Gateway->>Push: Push alert to nearby company apps (5km radius)
    Note over Gateway: T+5m: No bids received
    Gateway->>Push: Expand search radius to 15km
    Note over Gateway: T+10m: Still zero bids
    Gateway->>Bot: Post to Private "ServiceFinder Dispatch Bridge" Group
    Bot->>Partner: Broadcast: Urgent Job [Toul Kork · $25 · AC Repair]
    Partner->>Bot: Dispatcher taps inline button [Claim Job]
    Bot->>Gateway: Instantly assigns company & alerts customer
    Note over Gateway: T+15m: Worst-Case Fallback
    Gateway->>Ops: Alert Operations Concierge Desk
    Ops->>Customer: Direct Telegram / Phone Call to arrange manual dispatch
```

### 4.1 Automated Fallback Protocol
- **T = 0m**: Broadcasts to companies within a **5km radius**.
- **T = 5m**: Search radius auto-expands to **15km**.
- **T = 10m**: The NestJS Telegram Bot posts an urgent dispatch card with an inline `[Claim Job]` button into the private **ServiceFinder Partner Dispatch Channel** (150+ verified contractor dispatchers).
- **T = 15m**: The Customer screen surfaces an automated fallback card: *"Our Concierge Desk is personally finding your pro. Tap here to chat with us directly on Telegram."*

---

## 5. Stored Value Compliance, Idempotency & Payouts [SPEC-V3]

### 5.1 Regulatory Status: Accounting Ledgers vs. Stored Money
- **The Legal Line**: Under National Bank of Cambodia (NBC) regulations, holding unallocated stored value requires a licensed Payment Service Institution (PSI) charter.
- **Our Legal Structure**:
  - ServiceFinder **does not operate an e-wallet**.
  - All incoming escrow funds sit in an official **ABA PayWay Custodial Merchant Settlement Account**.
  - Internal database tables (`Transaction`, `WalletTransaction`) represent **bookkeeping accounts payable**, not bank deposits.
  - Funds are only held transiently pending service completion.

### 5.2 Webhook Idempotency & Bank Reconciliation [SPEC-V3]
```typescript
// NestJS Webhook Idempotency Lock
@Post('payway/webhook')
async handlePayWayWebhook(@Body() payload: PayWayWebhookDto, @Res() res: Response) {
  const lockKey = `webhook:payway:${payload.tran_id}`;
  const acquired = await this.redis.set(lockKey, 'LOCKED', 'EX', 86400, 'NX');
  if (!acquired) {
    return res.status(200).json({ status: 'ALREADY_PROCESSED' });
  }
  await this.paymentsService.processSettlement(payload);
  return res.status(200).json({ status: 'SUCCESS' });
}
```
- **Nightly Reconciliation Cron**: Runs daily at **02:00 AM ICT**. Pulls the daily settlement CSV export from the ABA PayWay API and matches every `tran_id` against the Prisma `Payment` table. Discrepancies generate a high-priority alert on the Admin console.

### 5.3 Payout Discipline
- **Minimum Withdrawal**: **\$20.00 USD**.
- **New Company Payout Hold**: First payout for any newly verified company is held for **7 days** to evaluate initial customer feedback and prevent hit-and-run fraud.
- **Negative Balance Clawback**: If a company terminates with a negative balance (unpaid cash commissions), the amount is deducted from their initial onboarding deposit.

---

## 6. Staff & Company Fleet Governance [SPEC-V3]

### 6.1 Roster Exclusivity (Dual-Employment Ban)
- In Prisma, `CompanyStaff` enforces a **unique constraint** on `(userId, companyId)`.
- A technician cannot be registered to two competing companies simultaneously, preventing schedule collisions, double-booking, and customer confusion.

### 6.2 In-Home Safety, Background Checks & Female Pros
- **Individual Technician KYC Badge**: Every technician must upload:
  1. National ID Card / Passport;
  2. Police Criminal Record Clearance Certificate (Khmer: *លិខិតថ្កោលទោស*);
  3. Trade Skill / Vocational Certificate.
- **Women-Friendly Service Filter**: Domestic cleaning and interior painting can be filtered for **"Female Pro Available"** to provide comfort for solo female homeowners.

### 6.3 In-Flight Company Suspension Protocol
If a company is banned or suspended while a technician is actively on a job:
1. Active job escrow remains **locked**;
2. Technician is permitted to finish the active job and collect signature;
3. Payout for that specific job is released to the technician directly via staff wallet;
4. Company account is instantly delisted from search and blocked from receiving future jobs.

---

## 7. Customer Experience, Retention & B2B Expansion [SPEC-V3]

### 7.1 Recurring Maintenance Plans (HVAC / AC Cleaning)
In Cambodia's tropical climate, AC units require chemical cleaning every 3 to 6 months.
- **Scheduled Automated Re-Booking**: Customers can toggle: *"Remind me to service this AC in 90 days."*
- **Push & Telegram Reminders**: Sent at Day 80 with a 1-tap re-booking discount code for the same trusted technician.

### 7.2 B2B Multi-Property Accounts (Property Managers)
- Corporate dashboard allows property management firms (serviced apartments, condo complexes) to:
  - Register up to 100 property addresses under one corporate billing umbrella;
  - Issue central purchase orders with consolidated monthly VAT invoices;
  - Track fleet dispatches across multiple rental units in real time.

---

## 8. Reviews, Algorithmic Fairness & Cold-Start [SPEC-V3]

### 8.1 Blind Reviews & Retaliation Shield
- Neither party can see the other's review or rating until **both have submitted** or after **7 days** have passed.
- Prevents technicians from leaving a retaliatory 1-star customer rating after receiving negative feedback.

### 8.2 Cold-Start Bootstrap for New Companies
To prevent new companies from being locked out by established players:
- **"Rising Pro" Algorithmic Boost**: Newly verified companies with zero reviews receive a guaranteed **15% impression allocation** in the search feed for their first 14 days.
- **Discount Incentive**: New companies can offer an introductory 10% discount on their first 5 bookings to earn initial verified reviews.

---

## 9. Privacy, Legal Documents & Device Constraints [SPEC-V3]

### 9.1 Staff GPS Tracking Boundaries
- Location streaming is **strictly active** only while in `TRAVELING` status.
- Once the technician taps `ARRIVED`, background GPS broadcasting is immediately terminated to protect worker privacy.

### 9.2 In-Home Photos & GDPR/Data Retention
- Before/after completion photos are retained in hot storage for **90 days** to support warranty claims, after which they are archived to cold storage.
- Customers have a 1-tap "Request Photo Purge" button on completed bookings to erase interior home photos after the 7-day warranty expires.

### 9.3 Low-End Android & Slow 3G Image Compression
- Over 70% of technicians use budget Android devices (Xiaomi, Vivo, Realme) on variable cellular connections.
- The mobile app (`frontend-expo`) automatically compresses all milestone photos client-side to **$\le 250\text{ KB}$ (JPEG 75% quality)** before initiating upload, eliminating upload timeouts in low-connectivity areas.

### 9.4 Cambodian Holiday Surge & Closure Calendar
- Integrated into `PricingRule`:
  - **Khmer New Year (April)**, **Pchum Ben (October)**, and **Water Festival (November)**.
  - Companies can toggle holiday availability and apply a pre-approved **+25% to +50% Holiday Surge Rate**, ensuring transparent pricing for customers during holiday periods.

---

## 10. Master Surface Comparison Matrix (Web vs. Mobile App)

```
┌────────────────────────────────────────────────────────┐
│                   NestJS API Gateway                   │
│      (v11.0.1 · 262 Endpoints · 6 Socket Gateways)     │
└───────────────────────────┬────────────────────────────┘
              ▲                             ▲
              │ (REST / WebSockets)         │ (REST / WebSockets)
              │                             │
    ┌─────────┴─────────────┐     ┌─────────┴─────────────┐
    │  Expo SDK 58 (Mobile) │     │  Next.js 16 (Web)     │
    │  Customer & Staff App │     │  Admin & Company Desk │
    └───────────────────────┘     └───────────────────────┘
```

| Core Capability | Customer (App) | Customer (Web) | Company (Web) | Company (App) | Staff (App) | Admin (Web) | Admin (App) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Discovery & Search Catalog** | ✅ [BUILT] | ✅ [BUILT] | ❌ | ❌ | ❌ | 👁️ [BUILT] | 👁️ [BUILT] |
| **Instant Request Broadcast** | ✅ [BUILT] | ❌ (App only) | 👁️ [BUILT] | ✅ [BUILT] | ❌ | 👁️ [BUILT] | 👁️ [BUILT] |
| **Telegram Concierge Fallback**| ✅ [SPEC-V3]| ❌ | ❌ | ❌ | ❌ | 👁️ [SPEC-V3]| 👁️ [SPEC-V3]|
| **Escrow Checkout (KHQR/Card)**| ✅ [BUILT] | ✅ [BUILT] | ❌ | ❌ | ❌ | 👁️ [BUILT] | 👁️ [BUILT] |
| **Scope Add-On Approval** | ✅ [SPEC-V3]| ❌ | 👁️ [SPEC-V3]| 👁️ [SPEC-V3]| ✅ [SPEC-V3]| 👁️ [SPEC-V3]| 👁️ [SPEC-V3]|
| **COD Pre-Funded Buffer Top-Up**| ❌ | ❌ | ✅ [SPEC-V3]| ✅ [SPEC-V3]| ❌ | 👁️ [SPEC-V3]| 👁️ [SPEC-V3]|
| **Fleet Dispatch Calendar** | ❌ | ❌ | ✅ [BUILT] | ⚡ (Quick) | ❌ | ❌ | ❌ |
| **Field State Machine Execution**| ❌ | ❌ | ❌ | ❌ | ✅ [BUILT] | ❌ | ❌ |
| **Offline Sync (`staffOfflineQueue`)| ❌ | ❌ | ❌ | ❌ | ✅ [BUILT] | ❌ | ❌ |
| **Milestone Photo Proof** | 👁️ [BUILT] | 👁️ [BUILT] | 👁️ [BUILT] | 👁️ [BUILT] | ✅ [BUILT] | 👁️ [BUILT] | 👁️ [BUILT] |
| **Digital Touch Signature** | ✅ [BUILT] | ❌ (View only) | ❌ | ❌ | ✅ [BUILT] | 👁️ [BUILT] | 👁️ [BUILT] |
| **CrewLock™ Escrow Release** | ✅ [BUILT] | ❌ (App only) | 💰 (90%) | 💰 (90%) | 💰 (Tips) | ⚖️ [BUILT] | ⚖️ [BUILT] |
| **Dispute Dossier Split** | 🚩 [BUILT] | 🚩 [BUILT] | 🚩 [BUILT] | 🚩 [BUILT] | ❌ | ⚖️ [BUILT] | 👁️ [BUILT] |
| **KYB Verification Queue** | ❌ | ❌ | 📄 [BUILT] | 📄 [BUILT] | ❌ | ✅ [BUILT] | ⚡ (Quick) |

*Legend: ✅ Full Execution · 👁️ Read-Only Inspection · ⚡ Quick Actions · ❌ Not Applicable · 💰 Revenue Credit · ⚖️ Mediation Split*

---

## 11. Launch Phasing & Success Scorecard

```mermaid
flowchart LR
    subgraph Launch["Phase 1: MVP Launch (Days 1–90)"]
        direction TB
        L1["City: Phnom Penh Core (Toul Kork, BKK1, Chamkarmon)"]
        L2["3 Services: AC Maintenance, Plumbing, Electrical"]
        L3["Payment: ABA PayWay KHQR + COD Buffer"]
        L4["Telegram Dispatch Bridge Fallback"]
        L5["Target Fleet: 15 Verified Companies (50 Technicians)"]
    end

    subgraph Scale["Phase 2: Commercial Scale (Month 4+)"]
        direction TB
        S1["B2B Multi-Property Manager Accounts"]
        S2["Company SaaS Subscription Tiers ($49/mo)"]
        S3["Featured Search Ads (MarketingCampaign)"]
        S4["Geographic Expansion: Siem Reap & Sihanoukville"]
    end

    Launch --> Scale
```

### 11.1 Key Success Metrics (KPIs)
- **Time to First Bid**: $\le 3.5\text{ minutes}$ from broadcast.
- **Job Completion Rate**: $\ge 88\%$ of accepted dispatches.
- **Dispute Rate**: $\le 2.5\%$ of completed bookings.
- **48h Auto-Release Trigger Rate**: $\le 12\%$ (reflecting active customer sign-offs).
- **Off-Platform Leakage Rate**: $< 5\%$ of initial booking inquiries.
