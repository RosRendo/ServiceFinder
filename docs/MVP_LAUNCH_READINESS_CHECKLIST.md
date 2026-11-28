# ServiceFinder: MVP Launch Readiness & Operational Gap Resolution Checklist

**Document Version**: 1.0.0  
**Target City**: Phnom Penh Core (Toul Kork, BKK1, Chamkarmon, Daun Penh)  
**Primary Categories**: Air Conditioning / HVAC, Plumbing, Home Electrical  

---

## 1. Top 5 Fatal Gaps & Resolution Status

| # | Gap Area | Operational Risk | Architectural Resolution | Implementation Priority |
|---|---|---|---|:---:|
| **1** | **In-Job Price Changes** | Technician discovers extra repairs/parts on site; customer feels extorted. | **Mandatory $10 Diagnostic Fee** (credited if repaired) + **In-App Digital Scope Add-On Request** with defect photo. | **P0 (Immediate)** |
| **2** | **Cash (COD) Disintermediation** | 60%+ cash payments lead to bypassed take-rate and lost revenue. | **Pre-funded Company Operating Buffer ($30 minimum)**; platform automatically debits 10% take-rate upon job completion. | **P0 (Immediate)** |
| **3** | **Zero-Bid Broadcast Vacuum** | Customer posts an emergency job; no one bids within 15m; customer churns. | **Automated 10m radius expansion** + **Telegram Bot Dispatch Bridge** to contractor channel + Concierge fallback. | **P0 (Immediate)** |
| **4** | **NBC Stored-Value Risk** | Virtual wallets holding funds without an NBC PSI license risk regulatory shutdown. | **Legal MoR partner model with ABA PayWay**; internal balances are strictly accounting ledgers, not bank deposits. | **P1 (Legal/Ops)** |
| **5** | **Webhook Idempotency & Rec** | Duplicate bank callbacks charge or credit twice; missing reconciliations. | **Redis atomic lock (`webhook:payway:tran_id`)** + **Nightly 02:00 AM bank settlement reconciliation cron**. | **P1 (Hardening)** |

---

## 2. Staff, Trust & Safety Governance

- [ ] **Dual-Employment Lock**: Enforce single-company exclusivity per technician via unique `(userId, companyId)` constraint in database.
- [ ] **Individual Technician KYC Badge**: Require National ID + Police Clearance Certificate (*លិខិតថ្កោលទោស*) before public dispatch.
- [ ] **Women-Friendly Service Filter**: Toggle for female technicians in domestic cleaning and home services.
- [ ] **In-Flight Suspension Protocol**: If a company is suspended mid-job, the active technician finishes the job and receives direct escrow release.

---

## 3. Cambodia-Specific Realities

- [ ] **Landmark-Based Addressing**: Require GPS map pin + mandatory landmark text field (e.g., *"behind Brown Coffee, near Wat Toul"*).
- [ ] **Client-Side Image Compression**: Compress all before/after photos client-side to $\le 250\text{ KB}$ before upload to withstand weak 3G/LTE connections.
- [ ] **Holiday Surge Calendar**: Pre-approved +25% to +50% surge rates during Khmer New Year, Pchum Ben, and Water Festival.
- [ ] **Telegram Dispatch Integration**: Broadcast instant request notifications directly to partner Telegram dispatch channels.

---

## 4. Launch KPIs & Guardrails

- **Time-to-First-Bid**: Target $< 3.5\text{ minutes}$.
- **Job Completion Rate**: Target $> 88\%$.
- **Dispute Rate**: Target $< 2.5\%$.
- **Off-Platform Leakage**: Target $< 5\%$.
