# Academic Risk Radar

> **Enterprise-grade Academic Risk Governance, Explainable Early-Warning Engine & Campus Operations Platform.**  
> Spot academic failure weeks before exams, automate attendance & exam detention governance, streamline OD/medical exemptions, and empower mentors with one-click parent escalations.

[![Live Deployment](https://img.shields.io/badge/Production-academicrisk.vercel.app-ecf59b?style=for-the-badge&logo=vercel&logoColor=09090b)](https://academicrisk.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js%2016-App%20Router-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL%2016-00e599?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Prisma](https://img.shields.io/badge/Prisma-32%20Models-2d3748?style=for-the-badge&logo=prisma)](https://prisma.io)
[![Vitest](https://img.shields.io/badge/Vitest-195%20Tests%20Passing-6e9f18?style=for-the-badge&logo=vitest)](https://vitest.dev/)

---

## 📌 Executive Summary

Traditional University Management Systems (UMS) act as passive, post-mortem data stores—noticing student distress only after a student has failed an exam, defaulted on attendance, or dropped out. **Academic Risk Radar** transforms university management into a proactive governance platform. It couples a **4-factor explainable early-warning mathematical model** with operational campus workflows:

* **Attendance Math & Safe-Skip Simulator:** Enforces strict boundary integrity ($Attended \le Held$) and models recovery deficits alongside safe-skip allowances.
* **Exam Hall Ticket & Defaulter Governance:** Automated detention gatekeeper with HOD condonation desk and dynamic, QR-verified Admit Cards.
* **OD & Medical Exemption Vault:** End-to-end leave application and verification workflow with automatic attendance compensation.
* **Tamper-Proof Parent Escalations:** Tokenized, zero-login guardian progress portal with 1-click WhatsApp notice generation and call logging.
* **Impact Measurement:** Matched-control 30/60/90-day intervention analysis evaluating Cohen's $d$ and statistical outcome deltas.

---

## 📊 System Scale & Verified Metrics

| Metric | Verified Repo Count | Details |
| :--- | :--- | :--- |
| **User Roles** | **5** | Student, Mentor, Teacher, Head of Department (HOD), Administrator |
| **Dedicated Portals** | **5** | Role-scoped access (`/student`, `/mentor`, `/teacher`, `/hod`, `/admin`) |
| **App Routes** | **69** | 58 page routes + 11 secure API handlers |
| **Prisma Models** | **32 Models** | Normalized relational schema on Neon PostgreSQL |
| **Automated Tests** | **37 Files (195 Tests)** | 100% passing Vitest test suite covering RBAC, math engines, & actions |
| **Theme Engine** | **Dual (Dark/Light)** | Obsidian + Pastel Bento with circular View Transition ripple |

---

## ⚡ Core Operational Modules

```text
               ┌──────────────────────────────────────────────┐
               │      4-FACTOR RISK ENGINE (35/30/20/15)      │
               └──────────────────────┬───────────────────────┘
                                      │
        ┌─────────────────────────────┼─────────────────────────────┐
        ▼                             ▼                             ▼
┌───────────────────┐       ┌───────────────────┐       ┌───────────────────┐
│ ATTENDANCE MATH   │       │ EXAM HALL TICKET  │       │ PARENT ESCALATION │
│ & SKIP SIMULATOR  │       │ & CONDONATION     │       │ & WHATSAPP LOG    │
├───────────────────┤       ├───────────────────┤       ├───────────────────┤
│ • Deficit Recovery│       │ • <65% Detained   │       │ • Secure Token URL│
│ • Safe-Skip Bunks │       │ • 65-75% HOD Desk │       │ • No Login Needed │
│ • OD Compensation │       │ • QR Hall Ticket  │       │ • 1-Click WhatsApp│
└───────────────────┘       └───────────────────┘       └───────────────────┘
```

### 1. Attendance Math & Safe-Skip Engine
* **Strict Integrity:** Front-end and server-side validation rejecting impossible values ($Attended > Held$).
* **Deficit Recovery Formula (Current % < Target):** Computes consecutive lectures required without absence:
  $$X = \left\lceil \frac{T \cdot \text{Held} - \text{Attended}}{1 - T} \right\rceil$$
* **Safe-Skip Allowance Formula (Current % $\ge$ Target):** Computes how many upcoming lectures a student can safely miss:
  $$Y = \left\lfloor \frac{\text{Attended} - (T \cdot \text{Held})}{T} \right\rfloor$$
* **Aggregate Reporting:** Dynamic multi-subject summation footer eliminating missing lecture counters.

### 2. Exam Hall Ticket & Defaulter Condonation Desk
* **4-State Governance Engine:**
  * `ELIGIBLE`: Overall attendance $\ge 75\%$ and 0 active disciplinary flags. Unlocks downloadable, printable QR-verified Hall Ticket.
  * `CONDONATION_REQUIRED`: Attendance between $65\%$ and $74.9\%$. Locks hall ticket and routes application to the HOD Condonation Desk.
  * `APPROVED_CONDONATION`: HOD reviews medical/OD justification and unlocks hall ticket with audit remarks.
  * `DETAINED`: Attendance $<65\%$ or active high-severity UMC. Hall ticket withheld permanently for the term.
* **HOD Condonation Desk (`/hod/condonation`):** Single-pane approval desk with student history, UMC status, and decision logging.

### 3. OD (Official Duty) & Medical Exemption Vault
* **Paperless Application (`/student/exemptions`):** Supports `MEDICAL`, `SPORTS_OD`, `HACKATHON_OD`, `COLLEGE_EVENT`, and `OTHER` with proof attachments.
* **Faculty/HOD Review Desk (`/teacher/exemptions`, `/hod/exemptions`):** Dual review pipeline with mandatory verification remarks.
* **Attendance Compensation Algorithm:** Automatically recalculates adjusted attendance without mutating raw records:
  $$\text{Adjusted Attendance \%} = \frac{\text{Attended} + \text{Approved Excused Lectures}}{\text{Held}} \times 100$$

### 4. Tamper-Proof Parent Escalations (`/parent/[token]`)
* **Zero-Login Token Architecture:** Generates signed, cryptographically secure 90-day access tokens. Parents view clean mobile-optimized status cards without registration hurdles.
* **Mentor WhatsApp Dispatcher (`/mentor/escalations`):** Pre-formats bilingual (English & Hindi) notice messages and triggers direct WhatsApp (`wa.me`) dispatch.
* **Audit Call Logbook:** Tracks calls with outcomes (`CONNECTED_INFORMED`, `CALL_UNANSWERED`, `NUMBER_INVALID`, `MEETING_AGREED`, `PARENT_DISPUTED`).

### 5. Student Self-Service Profile Hub (`/student/profile`)
* **Two-Tier Field Governance:**
  * *Editable Details:* Profile avatar, personal phone number, hostel/local address, permanent address, emergency contacts.
  * *System-Locked Credentials:* Registration number, roll number, department branch, current semester, and assigned mentor.

---

## 🎨 Dual Theme System (Obsidian & Botanical Lime)

Academic Risk Radar provides a cohesive dual-theme aesthetic built with zero layout shifts:
* **Dark Mode (Default):** Deep Obsidian Canvas (`#09090B`), Charcoal Bento Surfaces (`#131318`), and Butter-Lime Accents (`#ECF59B`).
* **Light Mode:** Warm Alabaster Canvas (`#F6F7F2`), Crisp Porcelain Cards (`#FFFFFF`), Zinc Ink (`#09090B`), and Botanical Lime (`#4D7C0F`).
* **Circular Transition:** Leverages the native browser **View Transitions API** to animate an expanding circular reveal wave originating directly from the user's click coordinates.

---

## 🛡️ Role-Based Permission Matrix (RBAC)

| Resource / Capability | Student | Teacher | Mentor | HOD | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Self Dashboard, Admit Card & Profile** | **Read / Edit** | — | — | — | — |
| **Attendance Calculator & Safe-Skip** | **Full** | — | — | — | — |
| **Class Attendance & Marks Entry** | — | **Write** | — | — | — |
| **Reg No Universal Lookup & UMC Log** | — | **Scoped** | — | — | — |
| **Student 360° Profile & Interventions** | — | Scoped | **Full** | Full | Full |
| **Parent Escalations & WhatsApp Dispatch** | — | — | **Full** | View | Full |
| **OD & Medical Exemption Vault** | Apply | **Review** | — | **Review** | Full |
| **Admit Card Condonation Desk** | View Status | — | — | **Approve / Reject** | Full |
| **Matched-Control Impact Analysis** | — | — | — | **Dept** | **All Depts** |
| **Bulk CSV/XLSX Import (7 Types)** | — | — | — | — | **Full** |

---

## 🛠️ Tech Stack & Architecture

* **Frontend:** Next.js 16 (App Router, Server Components, Server Actions), Tailwind CSS v4, Base UI, Recharts.
* **Backend & Database:** PostgreSQL via Neon Serverless, Prisma ORM 6.
* **Security & Auth:** Auth.js v5 (JWT Session, 8-hour `maxAge`), Argon2 password hashing, PostgreSQL-backed rate limiter (`lib/rate-limit.ts`), strict Content Security Policy.
* **Document Processing:** PDF-Lib (server-side dynamic report cards & admit cards), ExcelJS, PapaParse.
* **Quality Assurance:** Vitest 5 (37 test suites, 195 automated integration & unit tests).

---

## 🚀 Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/ashwaniipandey/academic-risk-radar.git
cd academic-risk-radar
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://user:password@ep-xyz.neon.tech/neondb?sslmode=require"
AUTH_SECRET="your-generated-auth-secret"
AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
CRON_SECRET="your-cron-secret"
ADMIN_EMAIL="admin@university.edu"
ADMIN_PASSWORD="SecureAdminPassword123!"
ADMIN_NAME="System Administrator"
```

### 3. Database Migration & Admin Bootstrap

```bash
npx prisma migrate deploy
npm run create-admin
```

### 4. Run Development & Test Suites

```bash
# Run test suite (195 tests)
npm test

# Production build verification
npm run build

# Start local server
npm run dev
```

---

## 📄 License & Attribution

Developed as a startup- and enterprise-ready university risk governance platform.  
Created by Ashwani Pandey — MIT License.
