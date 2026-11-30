# Academic Risk Radar

**Spot academic risk early, guide every mentoring conversation, and measure whether interventions actually help.**

![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Ready-000000?style=flat-square&logo=vercel)

**Why this exists:** In most colleges, academic struggle is noticed only after a student fails an exam or drops out because attendance logs, internal marks, and assignment counts live in disconnected spreadsheets. Academic Risk Radar turns those records into transparent risk scores, structured mentoring plans, strict student privacy controls, and 30/60/90-day outcome tracking in one formal university portal.

---

## Table of Contents

1. [Product Overview](#product-overview)
2. [Feature Matrix](#feature-matrix)
3. [System Architecture](#system-architecture)
4. [Data Model](#data-model)
5. [Core Workflows](#core-workflows)
6. [Risk Engine](#risk-engine)
7. [Role & Permission Matrix and Security Model](#role--permission-matrix-and-security-model)
8. [Design System](#design-system)
9. [Tech Stack](#tech-stack)
10. [Getting Started on Windows](#getting-started-on-windows)
11. [Importing Data](#importing-data)
12. [Testing and Quality](#testing-and-quality)
13. [Deployment on Vercel + Neon](#deployment-on-vercel--neon)
14. [Screenshots](#screenshots)
15. [Roadmap](#roadmap)
16. [Limitations and Honest Notes](#limitations-and-honest-notes)
17. [Contributing, License & Author](#contributing-license--author)

---

## Product Overview

- **Problem:** Warning signs appear weeks before finals—falling attendance, low internal test scores, missed lab assignments—but faculty lack a shared early-warning workflow and have no way to verify whether mentoring reduced risk over time.
- **Solution:** A role-scoped early-warning portal where administrators import institutional CSV/Excel records, configurable deterministic rules calculate explainable risk scores, mentors run structured interventions with action checklists, students view supportive guidance and privacy logs, and department heads monitor trends and matched-comparison impact.
- **Who it is for:** College students, faculty mentors, Heads of Department (HODs), and academic IT administrators.

| Metric (Verified in Repo) | Count |
| --- | --- |
| User Roles | **4** (`STUDENT`, `MENTOR`, `HOD`, `ADMIN`) |
| Role Dashboards | **4** dedicated portals (`/student`, `/mentor`, `/hod`, `/admin`) |
| App Routes | **50** (**40** page routes + **10** API route handlers) |
| Prisma Data Models | **21** models |
| Automated Tests | **31** test files (**126** passing Vitest tests) |

---

## Feature Matrix

| Capability | Student | Mentor | HOD | Admin |
| --- | --- | --- | --- | --- |
| Risk score, level badge & plain-language reasons | Self only | Assigned mentees | Own department (aggregate & detail) | All students |
| 6-month risk trend chart | Self only | Student detail | Department High-risk trend | Reports & validation |
| Attendance calculator & subject breakdown | Yes (`/student/subjects`) | View in student detail | Subject x semester heatmap | — |
| Interventions, action items & follow-ups | View shared notes, tick tasks | Create, edit, resolve, escalate | Monitor unattended cases | Impact view |
| Private vs. shared mentor notes | Sees shared notes only | Writes both | Views both (own dept) | Views both |
| Escalations to HOD / Counselling | — | Escalate intervention | Acknowledge / Resolve | View & receive fallback alerts |
| Bulk student reminder alerts | — | Yes (`/mentor/interventions`) | Send mentor reminders | — |
| Header alert bell (`Mark read` / `Mark all`) | Yes | Yes | Yes | Yes |
| Meetings & meeting requests | View & request (`/student/meetings`) | Schedule via interventions | — | — |
| 30/60/90-day matched impact analysis | — | — | Own department (`/hod/impact`) | All departments + filter (`/admin/impact`) |
| PDF / Excel / JSON / CSV exports | Self data (`JSON`/`CSV`) | — | Monthly PDF (`/hod/reports`) | Institution PDF/Excel, Audit CSV |
| Who-viewed-my-data log & deletion request | View & request (`/student/privacy`) | Logged on read | Logged on read | Approve/anonymise & cleanup |
| Bulk CSV/Excel import & delete-by-source | — | — | — | Yes (`/admin/import`) |
| Risk model weights & what-if simulation | — | — | — | Yes (`/admin/risk`) |
| Email templates, digests & invites | — | Weekly digest recipient | — | Yes (`/admin/notifications`, `/admin/users`) |
| Forced password change & account password | Yes | Yes | Yes | Yes |

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser (Student / Mentor / HOD / Admin)"] --> Proxy["proxy.ts (Auth.js JWT + mustChangePassword Gate)"]
  Proxy --> AppRouter["Next.js App Router Pages & Client UI"]
  AppRouter --> Actions["Server Actions & API Route Handlers"]
  Actions --> RateLimit["lib/rate-limit.ts (DB RateLimit)"]
  Actions --> Perms["lib/permissions.ts (Role & Scope Checks)"]
  Perms --> Audit["lib/audit.ts (AuditLog)"]
  Actions --> Domain["Domain Engines (Risk, Impact, Import, PDF/Excel)"]
  Domain --> Prisma["Prisma ORM"]
  Prisma --> Neon[("Neon PostgreSQL")]
  Actions --> Resend["Resend Email API (lib/email.ts)"]
  Cron["Vercel Cron (/api/cron/risk, /api/cron/digest)"] --> Actions
```

### Folder Structure

```text
academic-risk-radar/
├── app/
│   ├── account/password/      # Voluntary password change for all signed-in roles
│   ├── actions/               # Shared server actions (logout, unified alerts, password change)
│   ├── admin/                 # Admin portal (users, import, risk, impact, notifications, audit, privacy, reports)
│   ├── api/                   # REST endpoints (auth, exports, PDF/Excel reports, cron jobs)
│   ├── change-password/       # Forced password-change page for temporary passwords
│   ├── forgot-password/       # Public forgot-password token request flow
│   ├── hod/                   # HOD department portal (overview, heatmap, mentors, unattended, escalations, impact, reports)
│   ├── login/                 # Credentials sign-in screen
│   ├── mentor/                # Mentor portal (dashboard, student queue, student detail, interventions)
│   ├── set-password/[token]/  # One-time token password setup (invites & resets)
│   ├── student/               # Student portal (dashboard, subjects, action plan, meetings, privacy)
│   ├── globals.css            # Warm cream + indigo theme tokens, shadows, card & nav utilities
│   └── page.tsx               # Public landing page with Suspense-wrapped auth-aware navbar
├── components/                # Shared UI (PortalShell, AlertBell, ChangePasswordForm, landing, impact, shadcn/ui)
├── docs/                      # USER_GUIDE.md and DEMO_SCRIPT.md
├── lib/
│   ├── admin/                 # Audit query, calendar, privacy helpers, reports, risk-settings, validation
│   ├── hod/                   # Department queries, calculations, PDF generator
│   ├── impact/                # Pure 30/60/90-day comparison matching & queries
│   ├── import/                # CSV/Excel parser, dry-run validator, batch executor, sample templates
│   ├── mentor/                # Overdue/contact flags, intervention validation, scoped queries
│   ├── risk/                  # Pure risk scoring engine & recalculation service
│   ├── student/               # Student-only scoped queries
│   ├── audit.ts               # Immutable AuditLog writer
│   ├── email.ts               # Resend wrapper, template interpolation, EmailLog
│   ├── password.ts            # Argon2 temporary password generator
│   ├── password-token.ts      # Single-use SHA-256 hashed reset/invite tokens
│   ├── permissions.ts         # Central server-side RBAC & tenant isolation
│   ├── rate-limit.ts          # PostgreSQL-backed rate limiter
│   └── suggestions.ts         # Deterministic student guidance templates
├── prisma/
│   ├── schema.prisma          # 21 database models
│   └── migrations/            # Versioned SQL migrations
├── scripts/
│   └── create-admin.ts        # CLI bootstrap for the initial Admin user
├── auth.ts & auth.config.ts   # Auth.js v5 configuration (JWT strategy, 8h maxAge)
├── proxy.ts                   # Route protection & forced password-change enforcement
└── vercel.json                # Cron schedule (/api/cron/risk, /api/cron/digest)
```

---

## Data Model

```mermaid
erDiagram
  USER ||--o{ USER : "mentors"
  USER ||--o{ ENROLLMENT : "enrolls"
  SUBJECT ||--o{ ENROLLMENT : "has"
  USER ||--o{ ACADEMIC_RECORD : "has"
  SUBJECT ||--o{ ACADEMIC_RECORD : "records"
  USER ||--o{ RISK_SCORE : "scored"
  USER ||--o{ INTERVENTION : "receives"
  USER ||--o{ INTERVENTION : "conducts"
  INTERVENTION ||--o{ ACTION_ITEM : "contains"
  INTERVENTION ||--o{ ESCALATION : "escalates"
  USER ||--o{ ESCALATION : "sends"
  USER ||--o{ ALERT : "receives"
  USER ||--o{ ALERT : "about"
  USER ||--o{ IMPORT_JOB : "runs"
  USER ||--o{ AUDIT_LOG : "actors"
  USER ||--o{ SETTING_HISTORY : "changes"
  USER ||--o{ EMAIL_LOG : "receives"
  USER ||--o{ PASSWORD_TOKEN : "owns"
  USER ||--o{ DELETION_REQUEST : "requests"
  USER ||--o{ DELETION_REQUEST : "decides"
  USER ||--o{ STUDENT_OUTCOME : "records"

  USER {
    string id PK
    string email UK
    Role role
    string department
    string mentorId FK
    boolean mustChangePassword
    boolean active
    DataSource source
  }
  SUBJECT {
    string id PK
    string code UK
    string department
    DataSource source
  }
  ACADEMIC_RECORD {
    string id PK
    string studentId FK
    string subjectId FK
    string period
    float attendancePct
    float internalMarks
    int assignmentsSubmitted
    int assignmentsTotal
    DataSource source
  }
  RISK_SCORE {
    string id PK
    string studentId FK
    float score
    RiskLevel level
    json reasons
    string modelVersion
    datetime createdAt
  }
  INTERVENTION {
    string id PK
    string studentId FK
    string mentorId FK
    string type
    datetime meetingDate
    string notes
    string sharedNotes
    InterventionStatus status
    InterventionOutcome outcome
    float baselineRisk
  }
  ACTION_ITEM {
    string id PK
    string interventionId FK
    string title
    datetime dueDate
    boolean done
  }
  ALERT {
    string id PK
    string userId FK
    string studentId FK
    string message
    boolean read
  }
  ESCALATION {
    string id PK
    string interventionId FK
    string fromId FK
    Role toRole
    string status
  }
  SETTING {
    string key PK
    json value
  }
  RATE_LIMIT {
    string key PK
    int count
    datetime lockedUntil
  }
```

Standalone operational tables also present in [prisma/schema.prisma](file:///c:/Projects/academic-risk-radar/prisma/schema.prisma): `AcademicCalendar`, `JobRun`, `NotificationTemplate`, `SettingHistory`, `ImportJob`, `AuditLog`, `EmailLog`, `PasswordToken`, `DeletionRequest`, `StudentOutcome`, and `RateLimit`.

---

## Core Workflows

### (a) Data Import -> Risk Calculation -> Alert

```mermaid
flowchart LR
  CSV["Admin Uploads CSV/Excel"] --> DryRun["Dry-Run Validation"]
  DryRun --> Execute["Batch Import (source: DEMO/UCI/LPU)"]
  Execute --> Job["Recalculate Risk (Manual or Nightly Cron)"]
  Job --> Engine["computeRisk() Using Setting 'risk.model'"]
  Engine --> Score["Save RiskScore Snapshot"]
  Score --> Check{"Moved Into HIGH Risk?"}
  Check -- Yes --> Alert["Create Alert + Optional Mentor Email"]
  Check -- No --> Done["Dashboard & Trend Updated"]
```

An administrator validates and imports student, subject, enrollment, and academic-period data tagged by `source`. When recalculation runs (manually or via nightly cron inside an active `AcademicCalendar` window), `recalculateAll()` computes a fresh `RiskScore` per student using the current `risk.model` settings. Whenever a student newly enters `HIGH` risk, an unread `Alert` is created for their assigned mentor (and emailed if enabled in notification settings).

### (b) Mentor Intervention Lifecycle & Escalation

```mermaid
stateDiagram-v2
  [*] --> OPEN : "Mentor logs session + baselineRisk"
  OPEN --> IN_PROGRESS : "Follow-up & ActionItems active"
  IN_PROGRESS --> RESOLVED : "Outcome: IMPROVED or NO_CHANGE"
  OPEN --> ESCALATED : "Escalate to HOD or ADMIN"
  IN_PROGRESS --> ESCALATED : "Outcome set to ESCALATED"
  ESCALATED --> RESOLVED : "HOD acknowledges / resolves + Alert sent"
```

Mentors log counselling or tutoring sessions with a snapshot of the student's `baselineRisk`, private faculty notes, optional student-facing shared notes, action-item tasks, and follow-up dates. Cases progress from `OPEN` to `IN_PROGRESS` to `RESOLVED` with an outcome (`IMPROVED`, `NO_CHANGE`, or `ESCALATED`). Escalating creates a `PENDING` `Escalation` and alerts the department's active HOD (falling back to Admins for Counselling or missing HODs).

### (c) Login, Forced Password Change & Session

```mermaid
flowchart TD
  Login["Sign In at /login"] --> Rate["DB Rate Limit Check (5 attempts / 15m)"]
  Rate --> Verify["Argon2 Verify Password"]
  Verify --> JWT["Issue 8h Auth.js JWT (role, dept, mustChangePassword)"]
  JWT --> Gate{"mustChangePassword == true?"}
  Gate -- Yes --> Force["proxy.ts Redirects Every Page to /change-password"]
  Force --> Update["New >=10-char Password (Differs from Old)"]
  Update --> Clear["Clear Flag, AuditLog, Update Session -> Role Home"]
  Gate -- No --> Portal["Enter Role Dashboard (Optional /account/password)"]
```

Accounts created by an admin, reset by an admin, or created during bulk student import start with `User.mustChangePassword = true`. Auth.js checks PostgreSQL rate limits and verifies the argon2 hash, embedding `mustChangePassword` inside the JWT session. On every request, `proxy.ts` redirects users with `mustChangePassword = true` to `/change-password` until they choose a new password (`>= 10` characters, different from the temporary one).

### (d) Impact Analysis with Matched Comparison Group

```mermaid
flowchart LR
  Treated["Treated Intervention (has baselineRisk)"] --> SameDept["Filter Same-Department Peers"]
  SameDept --> NoIv["Exclude Peers With Intervention in [-30d, +90d]"]
  NoIv --> Match["Match Up to 3 Nearest Baseline RiskScores (+/- 10 pts within +/- 7d)"]
  Match --> Horizons["Compare 30d, 60d, 90d Score Change (+/- 7d Window)"]
  Horizons --> MinRule{"n_treated >= 5 and n_comparison >= 5?"}
  MinRule -- Yes --> Stats["Show Mean Change, Difference, 95% CI, Cohen's d"]
  MinRule -- No --> Withhold["Show 'Insufficient Data'"]
```

For every intervention with a baseline risk score, the pure analyser in [lib/impact/analysis.ts](file:///c:/Projects/academic-risk-radar/lib/impact/analysis.ts) compares `laterScore - baselineRisk` at 30, 60, and 90 days against up to 3 un-intervened same-department peers with similar starting risk (`+/- 10` points). If fewer than 5 treated or 5 comparison cases have data at a horizon, numeric statistics are suppressed to preserve privacy and prevent unreliable small-sample claims. Results show observational association rather than causal proof.

---

## Risk Engine

Risk weights, thresholds, and limits are stored in the `Setting` table under key `risk.model` and evaluated deterministically by `computeRisk()` in [lib/risk/engine.ts](file:///c:/Projects/academic-risk-radar/lib/risk/engine.ts).

| Component | Default Setting | How Sub-Score (`0–100`) Is Computed |
| --- | --- | --- |
| **Attendance** | Weight `35%`, Limit `75%` | For each latest-period subject `< 75%`: `30 + ((75 - att) / 75) * 70`; averaged across subjects |
| **Internal Marks** | Weight `30%`, Pass mark `40%` | Subject `< 40%`: `50 + ((40 - marks) / 40) * 50`; `40–59%`: mild risk up to `35`; averaged |
| **Assignments** | Weight `20%` | Across all latest-period subjects: `100 - (submitted / total * 100)` |
| **Trend** | Weight `15%` | If `>= 2` periods exist and avg marks or attendance dropped `> 5` points: `min(100, drop * 3)` |
| **Thresholds** | `LOW < 35`, `MEDIUM 35–65`, `HIGH > 65` | `Math.round(clamp(0, 100, weightedSum))` mapped to `LOW`, `MEDIUM`, or `HIGH` |

### Worked Example

Consider a student with 1 recorded period (`2026-03`) and 1 subject (`Maths`): **60%** attendance, **30%** internal marks, and **2 of 5** assignments submitted.

1. **Attendance (`60% < 75%`)**: `30 + ((75 - 60) / 75) * 70 = 30 + 14 = 44`. Contribution: `44 * 0.35 = 15.40`.
2. **Internal Marks (`30% < 40%`)**: `50 + ((40 - 30) / 40) * 50 = 50 + 12.5 = 62.5`. Contribution: `62.5 * 0.30 = 18.75`.
3. **Assignments (`2/5 = 40%`)**: `100 - 40 = 60`. Contribution: `60 * 0.20 = 12.00`.
4. **Trend (only 1 period)**: `0`. Contribution: `0 * 0.15 = 0.00`.
5. **Total Score**: `15.40 + 18.75 + 12.00 + 0 = 46.15` -> **`46`** -> **`MEDIUM`** (`35 <= 46 <= 65`).

**Explainability Principle:** Every `RiskScore` saves plain-language `reasons` sorted by descending weighted impact (`18.75` marks -> `15.40` attendance -> `12.00` assignments), so mentors and students see the exact drivers rather than an opaque number. Admins can preview threshold/weight edits in memory using **What-if simulation** before saving a new `modelVersion` or restoring a past version from `SettingHistory`.

---

## Role & Permission Matrix and Security Model

| Resource / Action | Student | Mentor | HOD | Admin |
| --- | --- | --- | --- | --- |
| Own profile, risk, subjects, meetings, privacy log | Read & self-service | — | — | — |
| Assigned mentees & interventions | — | Read & Write | — | — |
| Other mentor's students or alerts | Denied (`403` / fail) | Denied (`403` / fail) | Own dept read only | Read all |
| Department heatmaps, escalations, impact, PDF | Denied (`403`) | Denied (`403`) | Own department only | All departments (impact/reports) |
| Users, imports, risk settings, audit log, privacy | Denied (`403`) | Denied (`403`) | Denied (`403`) | Full access |
| Mark alerts as read | Own alerts only | Own alerts only | Own alerts only | Own alerts only |

### Security Controls
- **Server-Side Enforcement:** `lib/permissions.ts` (`requireUser`, `requireRole`, `assertCanViewStudent`, `canViewStudent`) is invoked in every route handler, page query, and server action—never UI-only.
- **Audit Trail:** Student reads, exports, logins, password changes, escalations, imports, and setting updates are stored in `AuditLog` (never storing plaintext passwords or email bodies).
- **Rate Limiting:** `lib/rate-limit.ts` uses the `RateLimit` PostgreSQL table across login (`5` failed attempts -> 15 min lockout), forgot-password, set-password, change-password, invites, data exports, and import uploads (`HTTP 429` on limit).
- **HTTP Security Headers:** `next.config.ts` sets `Content-Security-Policy` (`'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **Private vs. Shared Notes:** `Intervention.notes` is strictly excluded from student queries; students only receive `Intervention.sharedNotes`.
- **Forced Password Change:** `User.mustChangePassword` blocks access to every route via `proxy.ts` until replaced via `/change-password`.
- **Anonymised Deletion:** Approving a student `DeletionRequest` in `/admin/privacy` replaces the user's name (`Anonymised Student ...`) and email (`anon-<id>@deleted.local`), deactivates the account, clears `mentorId`, and redacts `Intervention.notes` (`[redacted]`) and `sharedNotes` (`null`) while preserving aggregate referential integrity.

---

## Design System

Formal university portal aesthetic combining warm cream surfaces with deep indigo accents, persisted light/dark mode (`arr-theme` via `next-themes`), and strict WCAG AA contrast (`>= 6.9:1` on card text).

### Colour Tokens (`app/globals.css`)

| Token | Light Mode | Dark Mode | Usage |
| --- | --- | --- | --- |
| `--background` | `#ede8d0` | `#16141c` | Page canvas |
| `--card` / `--popover` | `#fffdf6` | `#262235` | Raised cards, headers, popovers |
| `--sidebar` | `#f0edd8` | `#1b1822` | Left navigation rail |
| `--foreground` | `#1f1b2e` | `#ede8d0` | Primary body copy |
| `--muted-foreground` | `#5b566b` | `#b3aec0` | Secondary labels & captions |
| `--border` / `--input` | `#d9d2b0` | `#3a3550` | Card borders & inputs |
| `--primary` | `#3730a3` | `#8b8af0` | Primary buttons, focus accents, top card line |
| `--accent-surface` | `#ecebfb` | `#2f2b55` | Highlighted cards & nav pill hover |
| `--deep-panel` | `#1e1b4b` | `#2b2650` | Landing hero preview & CTA panel (`#ede8d0` text) |
| `--risk-low` | `#2f7d4f` | `#4ade80` | Low-risk badge & chart series |
| `--risk-medium` | `#8a5a12` | `#fbbf24` | Medium-risk badge & chart series |
| `--risk-high` | `#b83232` | `#f87171` | High-risk badge, critical alerts |
| `--chart-1` / `2` / `3` | `#3730a3` / `#0e6b63` / `#8a5a12` | `#8b8af0` / `#2dd4bf` / `#fbbf24` | Recharts series |

### Typography, Elevation & Accessibility
- **Typography:** `Inter` (`--font-sans`) for UI/prose and `Geist Mono` (`--font-mono`) for scores, dates, and codes.
- **Radius & Shadows:** Base `--radius: 0.5rem`; `.card-raised` uses `14px` radius, `2px` inset indigo top line, and layered indigo-tinted shadows (`--shadow-sm`, `--shadow-md`, `--shadow-lg`), with dark mode adding subtle indigo edge glow.
- **Components:** `.card-raised` / `.card-hover` stat cards, tinted `RiskBadge` components (always paired with `Low` / `Medium` / `High` text labels), flat data tables, and department attendance heatmaps.
- **Accessibility:** Clear `:focus-visible` `2px` focus ring (`--ring`), keyboard-accessible nav pills (`.landing-nav-link`), skip link, semantic landmarks, and `@media (prefers-reduced-motion: reduce)` disabling tilts, lifts, and transitions.

---

## Tech Stack

| Technology | Version | Why Chosen |
| --- | --- | --- |
| **Next.js (App Router)** | `16.4.6` | Unified React server/client rendering, Server Actions, Route Handlers, and `proxy.ts` route protection |
| **TypeScript** | `5` (strict) | End-to-end type safety across Prisma models, Zod schemas, and React components |
| **Prisma + Neon Postgres** | `6.19.3` | Type-safe migrations, relational integrity, JSON settings, and serverless Postgres pooling |
| **Auth.js (`next-auth`)** | `5.0.0-beta.32` | Stateless JWT sessions compatible with Next.js proxy middleware and custom session claims |
| **Argon2** | `0.45.2` | Memory-hard password hashing for user credentials and temporary passwords |
| **Tailwind CSS v4 + shadcn/ui** | `4.3.3` | Token-driven cream/indigo styling with accessible `@base-ui/react` primitives |
| **Recharts** | `3.11.3` | Responsive SVG charts for risk trends, department distributions, and impact bars |
| **Zod** | `4.6.7` | Strict runtime validation on every form, CSV row, and API payload |
| **Resend** | `6.41.0` | Simple transactional API for invites, password resets, high-risk alerts, and weekly digests |
| **PapaParse + ExcelJS + pdf-lib** | `5.7` / `4.4` / `1.17` | Reliable CSV/XLSX import parsing and server-generated PDF/Excel reports |
| **Vitest** | `5.1.2` | Fast unit, component (`jsdom`), and cross-tenant permission integration testing |

---

## Getting Started on Windows

### Prerequisites
- **Node.js** 20+ (includes `npm`)
- **PostgreSQL** database (e.g., Neon Postgres or local PostgreSQL)
- **Git**

### Setup Steps

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Create `.env` in the project root** with the required variable names (never commit real secrets):

| Variable | Status | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Required | PostgreSQL connection string for Prisma & Neon |
| `AUTH_SECRET` | Required | Secret used by Auth.js to sign session tokens |
| `AUTH_URL` | Required (prod) / Optional (dev) | Canonical portal URL (e.g., `http://localhost:3000`) |
| `NEXT_PUBLIC_APP_URL` | Optional | Base URL used in password-reset and invite email links |
| `CRON_SECRET` | Required (prod) | Secret authenticating `/api/cron/risk` and `/api/cron/digest` |
| `RESEND_API_KEY` | Optional | Resend API key for outbound emails |
| `EMAIL_FROM` | Optional | Sender address for transactional/digest emails |
| `SENTRY_DSN` | Optional | Sentry DSN for server exception reporting |
| `ADMIN_EMAIL` | Script only | Email for `npm run create-admin` |
| `ADMIN_PASSWORD` | Script only | Password for `npm run create-admin` |
| `ADMIN_NAME` | Script only | Display name for `npm run create-admin` |

3. **Apply database migrations:**
   ```powershell
   npx prisma migrate deploy
   ```

4. **Create the initial Admin user** (ensure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` are set in `.env` or your shell):
   ```powershell
   npm run create-admin
   ```

5. **Run the development server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000`.

6. **Run tests:**
   ```powershell
   npm test
   ```

---

## Importing Data

All domain records enter through `/admin/import` (or sample templates in [lib/import/templates.ts](file:///c:/Projects/academic-risk-radar/lib/import/templates.ts)). No fake data is hardcoded in source files.

### CSV Templates & Example Rows

- **`STUDENTS`**:
  ```csv
  name,email,department,semester,mentorEmail
  Aarav Sharma,aarav.sharma@university.edu,cse,2026-S1,mentor.cse@university.edu
  ```
- **`SUBJECTS`**:
  ```csv
  code,name,department
  CS101,Data Structures,cse
  ```
- **`ENROLLMENTS`**:
  ```csv
  studentEmail,subjectCode,semester
  aarav.sharma@university.edu,CS101,2026-S1
  ```
- **`ACADEMIC_RECORDS`**:
  ```csv
  studentEmail,subjectCode,period,attendancePct,internalMarks,assignmentsSubmitted,assignmentsTotal
  aarav.sharma@university.edu,CS101,2026-03,84.5,76,4,5
  ```
- **`OUTCOMES`**:
  ```csv
  studentEmail,period,result
  aarav.sharma@university.edu,2026-05,PASS
  ```

### Data Rules
- **Source Labels:** Every batch is tagged `DEMO`, `UCI`, or `LPU`.
- **Consistent Department Names:** Always write department names identically across user creation and CSV imports (for example, all lowercase `"cse"`—never mix `"cse"`, `"CSE"`, and `"Computer Science"`), because HOD scoping, heatmaps, and impact peer matching check exact equality.
- **Delete by Source:** Admins can purge test/sample batches cleanly from `/admin/import` by source (`DEMO`, `UCI`, or `LPU`) with typed confirmation.

---

## Testing and Quality

- **Run all unit, component, and integration tests:**
  ```powershell
  npm test
  ```
- **What is covered (31 files, 126 tests):**
  - Cross-role and cross-tenant isolation across API routes and server actions (`lib/__tests__/permissions.integration.test.ts`, `permissions.test.ts`).
  - Risk formula, edge cases, what-if simulation, threshold persistence, and alert creation (`lib/risk/__tests__/`, `app/admin/risk/__tests__/`).
  - Impact analysis matching (`+/- 7` days, `+/- 10` baseline, `< 5` suppression, 95% CI, Cohen's d).
  - CSV/Excel parsing, dry-run validation, password reset tokens, dialog reset behaviour, and PDF/Excel report exports.
- **Production build & TypeScript verification:**
  ```powershell
  npm run build
  ```

---

## Deployment on Vercel + Neon

1. Create a PostgreSQL database in **Neon** and copy its connection string as `DATABASE_URL`.
2. Import this repository into **Vercel** and configure the production environment variables:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `AUTH_URL` (production `https://...` URL)
   - `NEXT_PUBLIC_APP_URL` (production `https://...` URL)
   - `CRON_SECRET`
   - `RESEND_API_KEY`
   - `EMAIL_FROM`
3. Run `npx prisma migrate deploy` against the production database and bootstrap your admin with `npm run create-admin`.
4. **Scheduled Cron Jobs** ([vercel.json](file:///c:/Projects/academic-risk-radar/vercel.json), protected by `CRON_SECRET`):
   - `/api/cron/risk` (`30 20 * * *`): Daily risk recalculation (skips outside `AcademicCalendar` windows when configured).
   - `/api/cron/digest` (`0 8 * * 1`): Weekly Monday mentor digest email.

---

## Screenshots

Place screenshots in `docs/screenshots/` using these filenames:

- `docs/screenshots/landing-page.png` — Public landing page (warm cream + indigo hero and feature cards)
- `docs/screenshots/student-dashboard.png` — Student risk dashboard, reasons, and trend chart
- `docs/screenshots/mentor-student-detail.png` — Mentor intervention logger, private/shared notes, and action plan
- `docs/screenshots/hod-heatmap.png` — HOD department attendance heatmap and overview
- `docs/screenshots/admin-risk-whatif.png` — Admin risk settings, what-if simulation, and version history

---

## Roadmap

- **Now (Built):** Full 4-role portal (`STUDENT`, `MENTOR`, `HOD`, `ADMIN`), CSV/Excel import centre, configurable risk engine with what-if simulation, forced password change on temp passwords, header alert bells across all roles, intervention workflows, 30/60/90-day matched impact analysis, PDF/Excel reports, DB rate limiting, and full audit logging.
- **Next:** Custom verified email domain in Resend, automated ERP/SIS & LMS sync connectors, and institutional Google SSO.
- **Later:** Parent/guardian view (with student consent), mobile app, calibrated machine-learning risk weights trained on real multi-semester `StudentOutcome` data, and optional AI-assisted explanation summaries.

---

## Limitations and Honest Notes

- **Resend Free Plan:** Until a custom sending domain is verified in Resend, sandbox emails can only be delivered to the Resend account owner's verified email address.
- **Model Validation Needs Real Outcomes:** `/admin/validation` measures precision, recall, and accuracy against `StudentOutcome` rows (`PASS`, `FAIL`, `DROPOUT`), so meaningful calibration requires real historical outcomes from your institution.
- **Impact Is Association, Not Causal Proof:** Matched comparison groups reduce bias (including *regression to the mean* among high-risk students), but observational matching cannot prove causation the way a randomized controlled trial does.
- **Transitive `npm audit` Advisories:** Reported npm audit warnings sit inside transitive sub-dependencies (such as spreadsheet/build tooling) rather than application code and are tracked for upstream fixes.

---

## Contributing, License & Author

- **Contributing:** Open an issue or pull request following the rules in [PROJECT_RULES.md](file:///c:/Projects/academic-risk-radar/PROJECT_RULES.md) (keep changes focused, enforce `lib/permissions.ts` and `AuditLog`, and verify `npm test` and `npm run build` pass).
- **License:** _[Add your institution or open-source license here, e.g. MIT]_
- **Author:** _[Add author / team name]_

**Built with ReactJs (Next.js)**
