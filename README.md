# Academic Risk Radar

**Spot academic risk early, connect faculty and mentors on one student 360° record, and measure whether interventions actually help.**

![Next.js](https://img.shields.io/badge/Next.js-16.4-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6.19-2D3748?style=flat-square&logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Ready-000000?style=flat-square&logo=vercel)

**Why this exists:** In most colleges, academic struggle is noticed only after a student fails an exam or drops out because attendance logs, internal marks, UMC/discipline incidents, and mentoring follow-ups live in disconnected spreadsheets. Academic Risk Radar turns those records into explainable early-warning risk scores, lecture-accurate attendance tracking, a unified A-to-Z Student 360° profile with one-click PDF reports, two-way meeting requests, and 30/60/90-day matched-control impact analysis inside one role-scoped university portal.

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

- **Problem:** Warning signs appear weeks before finals—falling lecture attendance, low internal marks, missed assignments, hostel/personal issues, or UMC/discipline incidents—but faculty, mentors, and HODs lack a shared workflow and cannot verify whether interventions improved outcomes.
- **Solution:** A 5-role university early-warning and UMS platform where administrators bulk-import CSV/XLSX records (`STUDENTS`, `SUBJECTS`, `ENROLLMENTS`, `ACADEMIC_RECORDS`, `OUTCOMES`, `STUDENT_PROFILES`, `SEMESTER_RESULTS`), subject teachers record lecture-wise attendance, marks, UMC cases, tasks, and faculty notes, mentors manage A-to-Z Student 360° profiles and structured interventions, students track tasks, exact lecture attendance, and Mentor/HOD meeting requests, and HODs oversee department risk, discipline, and matched-control impact.
- **Who it is for:** College students, subject teachers/faculty, faculty mentors, Heads of Department (HODs), and academic IT administrators.

| Metric (Verified in Repo) | Count |
| --- | --- |
| User Roles | **5** (`STUDENT`, `MENTOR`, `TEACHER`, `HOD`, `ADMIN`) |
| Role Dashboards | **5** dedicated portals (`/student`, `/mentor`, `/teacher`, `/hod`, `/admin`) |
| App Routes | **61** (**50** page routes + **11** API route handlers) |
| Prisma Data Models | **28** models |
| Automated Tests | **34** test files (**168** passing Vitest tests) |

---

## Feature Matrix

| Capability | Student | Mentor | Teacher | HOD | Admin |
| --- | --- | --- | --- | --- | --- |
| Explainable 4-factor risk score & 6-month trend | Self only | Assigned mentees | Scope students | Own dept | All students |
| Lecture-wise & overall aggregate attendance (`computeSubjectAttendance` / `computeOverallAttendance`) | Self (`/student/subjects`) | Queue & 360° profile | Class entry (`/teacher/classes`) | Dept heatmap (`/hod/heatmap`) | All profiles |
| A-to-Z Student 360° profile & one-click PDF (`/api/students/[id]/report`) | — | Yes (`/mentor/students/[id]`) | Yes (`/teacher/students/[id]`) | Yes (`/hod/students/[id]`) | Yes (`/admin/students/[id]`) |
| UMC & Discipline tracker | View own records in profile/PDF | Queue badge & 360° view | Log & update own (`/teacher/discipline`) | Dept oversight & resolve (`/hod/discipline`) | Full visibility |
| Two-way Meeting Requests (`Mentor` / `Dept HOD`) | Request & track (`/student/meetings`) | Approve / Reschedule / Decline (`/mentor/meetings`) | — | Approve / Reschedule / Decline (`/hod/meetings`) | — |
| Assigned `StudentTask` & `ActionItem` checklists | Update status & tick (`/student/action-plan`) | Assign tasks & action items | Assign tasks (`/teacher/tasks-notes`) | Assign tasks (`/hod/students/[id]`) | — |
| Scoped `FacultyNote` (`FACULTY_ONLY`, `MENTOR_AND_HOD`, `SHARED_WITH_STUDENT`) | Sees `SHARED_WITH_STUDENT` only | Read & write | Read & write | Dept read & write | Read & write |
| Interventions, private/shared notes & escalations | Sees `sharedNotes` only | Create, edit, resolve, escalate | Never sees `Intervention.notes` | Read-only + resolve escalations | Impact & audit |
| Matched-control 30/60/90-day impact analysis | — | — | — | Own department (`/hod/impact`) | All depts (`/admin/impact`) |
| Bulk CSV/XLSX import (`7` types) & delete-by-source | — | — | — | — | Yes (`/admin/import`) |
| Teacher–Subject mappings & user administration | — | — | Assigned via Admin | — | Yes (`/admin/users`) |
| Risk weights (`35/30/20/15`), what-if simulation & history | — | — | — | — | Yes (`/admin/risk`) |
| Who-viewed-my-data audit log, self export (`JSON`/`CSV`) & deletion requests | View & request (`/student/privacy`) | Logged on read | Logged on read | Logged on read | Approve/anonymise (`/admin/privacy`) |

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser (Student / Mentor / Teacher / HOD / Admin)"] --> Proxy["proxy.ts (Auth.js JWT + mustChangePassword Gate)"]
  Proxy --> AppRouter["Next.js App Router Pages & Client UI"]
  AppRouter --> Actions["Server Actions & API Route Handlers"]
  Actions --> RateLimit["lib/rate-limit.ts (DB RateLimit)"]
  Actions --> Perms["lib/permissions.ts (Role & Scope Checks)"]
  Perms --> Audit["lib/audit.ts (AuditLog)"]
  Actions --> Domain["Domain Engines (Risk, Attendance, Impact, Import, PDF/Excel)"]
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
│   ├── admin/                 # Admin portal (users, TeacherSubject mapping, import, risk, impact, privacy, audit, reports)
│   ├── api/                   # REST endpoints (auth, student exports, A-to-Z PDF report, HOD/Admin reports, cron jobs)
│   ├── change-password/       # Forced password-change gate for temporary passwords
│   ├── forgot-password/       # Public forgot-password token request flow
│   ├── hod/                   # HOD portal (overview, heatmap, mentors, unattended, escalations, discipline, meetings, impact, reports)
│   ├── login/                 # Credentials sign-in screen
│   ├── mentor/                # Mentor portal (dashboard, queue, 360° profile/UMS panel, interventions, meetings)
│   ├── set-password/[token]/  # One-time token password setup (invites & resets)
│   ├── student/               # Student portal (dashboard, subjects, action plan + tasks/notes, meetings, privacy)
│   ├── teacher/               # Teacher portal (overview, classes/marks entry, students, UMC & discipline, tasks & notes)
│   ├── globals.css            # Locked Obsidian + Pastel Bento tokens (#09090B canvas, #ECF59B primary accent)
│   └── page.tsx               # Public landing page (Hero bento, 3D radar background, workflow, role showcase, footer)
├── components/                # Shared UI (PortalShell, StudentFullProfile, MeetingRequestsInbox, AlertBell, landing, impact, ui)
├── docs/                      # USER_GUIDE.md and DEMO_SCRIPT.md
├── lib/
│   ├── admin/                 # Audit query, calendar, privacy helpers, reports, risk-settings, validation
│   ├── hod/                   # Department queries, heatmap/workload calculations, PDF generator
│   ├── impact/                # Pure 30/60/90-day matched-control comparison & queries
│   ├── import/                # CSV/XLSX parser, 7-type dry-run validator, batch executor, sample templates
│   ├── meetings/              # Two-way meeting request validation, target resolution & service helpers
│   ├── mentor/                # Overdue/contact flags, intervention validation, scoped queries
│   ├── risk/                  # Pure 4-factor risk scoring engine & recalculation service
│   ├── student/               # Student-only scoped queries (shared notes & tasks filtered server-side)
│   ├── students/              # Unified A-to-Z full-profile loader, note visibility filter & PDF generator
│   ├── teacher/               # Teacher-scoped queries & Zod validation schemas
│   ├── attendance.ts          # Pure lecture-wise & overall aggregate attendance engine
│   ├── audit.ts               # Immutable AuditLog writer
│   ├── email.ts               # Resend wrapper, template interpolation, EmailLog
│   ├── password.ts            # Argon2 password hashing & temporary password generator
│   ├── password-token.ts      # Single-use SHA-256 hashed reset/invite tokens
│   ├── permissions.ts         # Central server-side RBAC & tenant/subject isolation
│   ├── rate-limit.ts          # PostgreSQL-backed rate limiter
│   └── suggestions.ts         # Deterministic student guidance templates
├── prisma/
│   ├── schema.prisma          # 28 database models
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
  USER ||--o| STUDENT_PROFILE : "has"
  USER ||--o{ SEMESTER_RESULT : "earns"
  USER ||--o{ USER : "mentors"
  USER ||--o{ TEACHER_SUBJECT : "teaches"
  SUBJECT ||--o{ TEACHER_SUBJECT : "assigned"
  USER ||--o{ ENROLLMENT : "enrolls"
  SUBJECT ||--o{ ENROLLMENT : "has"
  USER ||--o{ ACADEMIC_RECORD : "records"
  SUBJECT ||--o{ ACADEMIC_RECORD : "for"
  USER ||--o{ RISK_SCORE : "scored"
  USER ||--o{ INTERVENTION : "receives"
  USER ||--o{ INTERVENTION : "conducts"
  INTERVENTION ||--o{ ACTION_ITEM : "contains"
  INTERVENTION ||--o{ ESCALATION : "escalates"
  USER ||--o{ DISCIPLINE_RECORD : "subject_of"
  USER ||--o{ MEETING_REQUEST : "requests"
  USER ||--o{ STUDENT_TASK : "assigned_to"
  USER ||--o{ FACULTY_NOTE : "about"
  USER ||--o{ ALERT : "receives"
  USER ||--o{ AUDIT_LOG : "actors"
```

All **28** models in [prisma/schema.prisma](file:///c:/Projects/academic-risk-radar/prisma/schema.prisma):
- **Identity & Academic Structure:** `User`, `Subject`, `TeacherSubject`, `Enrollment`, `StudentProfile`, `SemesterResult`, `AcademicRecord`, `StudentOutcome`.
- **Early Warning & Interventions:** `RiskScore`, `Intervention`, `ActionItem`, `Escalation`, `Alert`.
- **UMS Campus Collaboration:** `DisciplineRecord`, `MeetingRequest`, `StudentTask`, `FacultyNote`.
- **Operations, Governance & Security:** `Setting`, `SettingHistory`, `JobRun`, `AcademicCalendar`, `NotificationTemplate`, `ImportJob`, `AuditLog`, `EmailLog`, `PasswordToken`, `DeletionRequest`, `RateLimit`.

---

## Core Workflows

### (a) Lecture-Wise Attendance, Bulk Import & Risk Calculation

```mermaid
flowchart LR
  Input["Admin Bulk Import (CSV/XLSX) or Teacher Marks/Lecture Entry"] --> Exact["computeSubjectAttendance() & computeOverallAttendance()"]
  Exact --> Upsert["AcademicRecord (lecturesHeld, lecturesAttended, attendancePct, maxMarks, grade)"]
  Upsert --> Engine["computeRisk() Using Setting 'risk.model' (35/30/20/15)"]
  Engine --> Score["Save RiskScore Snapshot"]
  Score --> Check{"Moved Into HIGH Risk?"}
  Check -- Yes --> Alert["Create Mentor Alert + Optional Email"]
  Check -- No --> Done["Student 360°, Heatmaps & Dashboards Updated"]
```

Attendance is computed exactly from `lecturesAttended / lecturesHeld` whenever lecture counts exist (falling back cleanly to imported `attendancePct` for legacy rows) and aggregated across each student's latest period per unique `subjectId` without double-counting historical months. Both Admin bulk imports and Teacher class updates recalculate student risk scores automatically.

### (b) Two-Way Meeting Request Lifecycle (`Student ↔ Mentor / HOD`)

Students submit structured meeting requests (`topic`, `message`, optional `preferredDate`) routed either to their assigned active `MENTOR` or their department's active `HOD`. Recipients manage incoming requests in `/mentor/meetings` or `/hod/meetings` (`APPROVED` / `RESCHEDULED` with required date/time & optional venue/link, `DECLINED`, or `COMPLETED`), automatically generating unread `Alert`s and `AuditLog` entries.

### (c) UMC / Discipline, Tasks & Scoped Faculty Notes

Teachers and HODs log `DisciplineRecord` cases (`UMC`, `DISCIPLINE`, `ATTENDANCE_WARNING`, `MISCONDUCT` with `LOW`/`MEDIUM`/`HIGH`/`CRITICAL` severity). `UMC`, `HIGH`, and `CRITICAL` logs alert both the student's mentor and department HOD(s). Faculty, Mentors, and HODs also assign `StudentTask` items (which students update between `PENDING`, `IN_PROGRESS`, and `COMPLETED` on `/student/action-plan`) and author visibility-scoped `FacultyNote`s (`FACULTY_ONLY`, `MENTOR_AND_HOD`, or `SHARED_WITH_STUDENT`).

### (d) Matched-Control Impact Analysis (`30 / 60 / 90 Days`)

For every intervention with a `baselineRisk`, [lib/impact/analysis.ts](file:///c:/Projects/academic-risk-radar/lib/impact/analysis.ts) compares `laterScore - baselineRisk` at 30, 60, and 90 days against up to 3 un-intervened same-department peers with similar starting risk (`+/- 10` points within `+/- 7` days). Statistics (`mean change`, `95% CI`, `Cohen's d`) are withheld whenever treated or comparison samples drop below `5`.

---

## Risk Engine

Risk weights, thresholds, and limits are stored in the `Setting` table under key `risk.model` and evaluated deterministically by `computeRisk()` in [lib/risk/engine.ts](file:///c:/Projects/academic-risk-radar/lib/risk/engine.ts).

| Component | Default Setting | How Sub-Score (`0–100`) Is Computed |
| --- | --- | --- |
| **Attendance** | Weight `35%`, Limit `75%` | For each latest-period subject `< 75%`: `30 + ((75 - att) / 75) * 70`; uses exact `lecturesAttended / lecturesHeld` when present |
| **Internal Marks** | Weight `30%`, Pass mark `40%` | Subject `< 40%`: `50 + ((40 - marks) / 40) * 50`; `40–59%`: mild risk up to `35`; averaged |
| **Assignments** | Weight `20%` | Across all latest-period subjects: `100 - (submitted / total * 100)` |
| **Trend** | Weight `15%` | If `>= 2` periods exist and avg marks or attendance dropped `> 5` points: `min(100, drop * 3)` |
| **Thresholds** | `LOW < 35`, `MEDIUM 35–65`, `HIGH > 65` | `Math.round(clamp(0, 100, weightedSum))` mapped to `LOW`, `MEDIUM`, or `HIGH` |

**Explainability:** Every `RiskScore` stores human-readable `reasons` sorted by descending weighted impact. Admins can preview edits with **What-if simulation** in `/admin/risk` and restore prior versions from `SettingHistory`.

---

## Role & Permission Matrix and Security Model

| Resource / Action | Student | Mentor | Teacher | HOD | Admin |
| --- | --- | --- | --- | --- | --- |
| Own dashboard, subjects, tasks, meeting requests, privacy | Read & self-service | — | — | — | — |
| Assigned mentees (360°, UMS profile edit, interventions, meetings) | — | Read & Write | — | — | — |
| Dept or `TeacherSubject` students (marks, attendance, UMC, tasks, notes) | — | — | Read & Write | — | — |
| Own department overview, heatmaps, UMC oversight, meetings, impact, PDF | — | — | — | Read & Write | Impact & Reports |
| Private mentor `Intervention.notes` | Never visible | Read & Write | Never visible | Own dept read-only | Read-only |
| `FacultyNote` visibility | `SHARED_WITH_STUDENT` only | `MENTOR_AND_HOD`, `SHARED_WITH_STUDENT`, authored | `FACULTY_ONLY`, `SHARED_WITH_STUDENT`, authored | Own dept notes | Full visibility |
| Users, `TeacherSubject` mapping, bulk import, risk settings, audit, privacy | Denied (`403`) | Denied (`403`) | Denied (`403`) | Denied (`403`) | Full access |

### Security Controls
- **Central Server RBAC (`lib/permissions.ts`):** `requireUser`, `requireRole`, `canViewStudent`, and `assertCanViewStudent` enforce role, mentor assignment, teacher department/`TeacherSubject` enrollment, and HOD department boundaries on every page, server action, and API route (`/api/students/[id]/report` returns `403` on unauthorized access).
- **Immutable Audit Trail (`AuditLog`):** Logs profile views (`STUDENT_PROFILE_VIEW`, `STUDENT_360_VIEWED`), report downloads, logins, password changes, academic updates, discipline cases, meeting requests, tasks, notes, imports, and settings changes.
- **PostgreSQL Rate Limiting (`lib/rate-limit.ts`):** Enforced across login (`5` failed attempts -> 15 min lockout), password tokens, invites, exports, imports, and student meeting requests (`10` requests/hour).
- **CSP & Security Headers (`next.config.ts`):** Strict `Content-Security-Policy` (`'self'`, zero external scripts/CDNs), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Strict-Transport-Security`.
- **Forced Password Change (`proxy.ts`):** New/reset/imported accounts with `mustChangePassword = true` are gated at `/change-password` until a new `>= 10`-character password is set.

---

## Design System

Academic Risk Radar uses a single **locked Obsidian + Pastel Bento dark aesthetic** (no light/dark theme toggle) built for readability, crisp contrast, and CSP safety.

### Colour Tokens (`app/globals.css`)

| Token | Value | Usage |
| --- | --- | --- |
| `--background` | `#09090b` | Primary Obsidian canvas (`#000000` / `#09090B`) |
| `--card` / `--deep-panel` | `#131318` | Elevated charcoal dashboard & bento cards |
| `--sidebar` | `#0e0e12` | Left navigation rail |
| `--foreground` | `#f8f8fa` | Primary text & headings |
| `--muted-foreground` | `#a1a1b5` | Secondary labels & metadata |
| `--border` / `--input` | `#262634` | Hairline borders & input outlines |
| `--primary` / `--pastel-lime` | `#ecf59b` | Butter-Lime primary CTA buttons, active pills, Student badge |
| `--pastel-pink` | `#ffd6ee` | Admin badge & accent bento surfaces |
| `--pastel-lavender` | `#c8b6ff` | Mentor badge & coordination accents |
| `--pastel-yellow` | `#fde68a` | HOD badge & warning highlights |
| `--pastel-coral` | `#ff8c73` | Coral UMC/discipline indicators |
| Mint (`TEACHER` badge) | `#86efac` | Teacher/Faculty role badge & class indicators |
| `--risk-low` / `--risk-medium` / `--risk-high` | `#4ade80` / `#fbbf24` / `#ff6b6b` | Risk indicators (always paired with explicit text labels) |

### Typography & Motion
- **Typography (`next/font/google`):** `Plus Jakarta Sans` (`--font-display`), `Inter` (`--font-sans`), and `Geist Mono` (`--font-mono`) for numbers, scores, and codes.
- **Motion & CSP:** Inline SVG + CSS + `framer-motion` animations respecting `prefers-reduced-motion`; zero external images or CDN scripts.

---

## Tech Stack

| Technology | Version | Purpose |
| --- | --- | --- |
| **Next.js (App Router + Turbopack)** | `16.4.6` | Cache Components, Server Components, Server Actions, API Routes, `proxy.ts` |
| **TypeScript** | `5` (strict) | End-to-end static type safety |
| **Prisma + Neon Postgres** | `6.19.3` | Versioned migrations, relational integrity, serverless PostgreSQL |
| **Auth.js (`next-auth`)** | `5.0.0-beta.32` | JWT sessions (`8h` maxAge) with role, department & `mustChangePassword` claims |
| **Argon2** | `0.45.2` | Memory-hard password hashing |
| **Tailwind CSS v4 + `@base-ui/react`** | `4.3.3` | Obsidian + Pastel Bento styling & accessible dialog/select primitives |
| **Recharts** | `3.11.3` | Responsive risk trend, department distribution, and impact charts |
| **Zod** | `4.6.7` | Runtime validation across every server action, API endpoint, and CSV import row |
| **PapaParse + ExcelJS + pdf-lib** | `5.7` / `4.4` / `1.17` | CSV/XLSX parsing, Excel reports, and server-side A-to-Z & HOD PDF generation |
| **Resend** | `6.41.0` | Transactional invites, resets, alerts, and weekly mentor digests |
| **Vitest** | `5.1.2` | Unit, component (`jsdom`), and cross-role/tenant permission integration tests |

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

2. **Create `.env` in the project root** with the required environment variables (never commit real secrets):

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

4. **Create the initial Admin user** (ensure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` are set in `.env`):
   ```powershell
   npm run create-admin
   ```

5. **Run the development server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000`.

6. **Run tests & verify build:**
   ```powershell
   npm test
   npm run build
   ```

---

## Importing Data

All domain records enter through `/admin/import` using CSV or XLSX files (sample templates in [lib/import/templates.ts](file:///c:/Projects/academic-risk-radar/lib/import/templates.ts)). No fake data is hardcoded in source files.

### Supported Import Types (`7`) & Example Rows

- **`STUDENTS`**:
  ```csv
  name,email,department,semester,mentorEmail
  Aarav Sharma,aarav.sharma@university.edu,CSE,2026-S1,mentor.cse@university.edu
  ```
- **`SUBJECTS`**:
  ```csv
  code,name,department
  CS101,Data Structures,CSE
  ```
- **`ENROLLMENTS`**:
  ```csv
  studentEmail,subjectCode,semester
  aarav.sharma@university.edu,CS101,2026-S1
  ```
- **`ACADEMIC_RECORDS`** *(supports exact `lecturesHeld`/`lecturesAttended` or direct `attendancePct`, plus `maxMarks` & `grade`)*:
  ```csv
  studentEmail,subjectCode,period,lecturesHeld,lecturesAttended,attendancePct,internalMarks,maxMarks,grade,assignmentsSubmitted,assignmentsTotal
  aarav.sharma@university.edu,CS101,2026-03,40,34,,76,100,A,4,5
  ```
- **`OUTCOMES`**:
  ```csv
  studentEmail,period,result
  aarav.sharma@university.edu,2026-05,PASS
  ```
- **`STUDENT_PROFILES`** *(A-to-Z campus metadata: Reg No, Section, Batch, CGPA, Hosteller/Day Scholar, Guardian contacts)*:
  ```csv
  studentEmail,regNo,section,batch,currentSemester,cgpa,residenceType,hostelName,roomNumber,phone,guardianName,guardianPhone
  aarav.sharma@university.edu,2026CSE001,K24CS-A,2024-2028,Sem 4,8.25,HOSTELLER,BH-4,412,+91-9000000001,Rajesh Sharma,+91-9000000002
  ```
- **`SEMESTER_RESULTS`** *(historical semester TGPA, credits earned, and backlog count)*:
  ```csv
  studentEmail,semester,tgpa,creditsEarned,backlogs
  aarav.sharma@university.edu,2025-S1,8.10,22,0
  ```

### Data Rules
- **Source Labels:** Every batch is tagged `DEMO`, `UCI`, or `LPU` and can be cleanly purged via **Delete by Source** in `/admin/import`.
- **Consistent Department Names:** Keep department spelling identical across user creation and CSV imports (e.g., `"CSE"` or `"cse"` consistently) because HOD scoping, Teacher scoping, heatmaps, and impact peer matching check exact equality.

---

## Testing and Quality

- **Run all unit, component, and permission integration tests:**
  ```powershell
  npm test
  ```
- **Verified Coverage (`34` test files, `168` tests):**
  - Cross-role and cross-department/subject isolation across all 5 roles, API routes, and server actions (`lib/__tests__/permissions.integration.test.ts`, `permissions.test.ts`).
  - Pure lecture-wise & overall aggregate attendance engine (`lib/__tests__/attendance.test.ts`).
  - Risk formula, what-if simulation, threshold persistence, and alert triggers (`lib/risk/__tests__/`, `app/admin/risk/__tests__/`).
  - Two-way meeting request validation & target resolution (`lib/meetings/__tests__/service.test.ts`), Teacher actions & UMC alerts (`app/teacher/__tests__/actions.test.ts`), Student shared-note filtering (`lib/student/__tests__/queries.test.ts`), and A-to-Z PDF report generation (`lib/students/__tests__/profile-pdf.test.ts`).
  - Matched-control impact analysis (`lib/impact/__tests__/`), CSV/XLSX parsing & 7-type validation (`lib/import/__tests__/`), password tokens, and UI dialog resets.
- **Production build & TypeScript check:**
  ```powershell
  npm run build
  ```

---

## Deployment on Vercel + Neon

1. Provision a PostgreSQL database in **Neon** and copy its pooled/direct connection string as `DATABASE_URL`.
2. Import this repository into **Vercel** and set all required production environment variables:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `AUTH_URL` (`https://<your-domain>`)
   - `NEXT_PUBLIC_APP_URL` (`https://<your-domain>`)
   - `CRON_SECRET`
   - `RESEND_API_KEY` and `EMAIL_FROM` *(optional for email delivery)*
3. Run migrations against your production database and create the initial Admin account:
   ```powershell
   npx prisma migrate deploy
   npm run create-admin
   ```
4. **Scheduled Vercel Cron Jobs** ([vercel.json](file:///c:/Projects/academic-risk-radar/vercel.json), authenticated via `CRON_SECRET`):
   - `/api/cron/risk` (`30 20 * * *`): Nightly risk recalculation (respects active `AcademicCalendar` windows).
   - `/api/cron/digest` (`0 8 * * 1`): Weekly Monday mentor digest email.

---

## Screenshots

Place screenshots in `docs/screenshots/` using these filenames:

- `docs/screenshots/landing-page.png` — Public Obsidian + Pastel Bento landing page with 3D radar backdrop
- `docs/screenshots/student-dashboard.png` — Student risk dashboard, subject calculator, tasks & meeting requests
- `docs/screenshots/teacher-classes.png` — Teacher classes view with live lecture-wise attendance & marks modal
- `docs/screenshots/mentor-student-360.png` — Mentor A-to-Z Student 360° profile, UMS panel, and interventions
- `docs/screenshots/hod-discipline.png` — HOD department overview, heatmap, and UMC & Discipline oversight
- `docs/screenshots/admin-risk-whatif.png` — Admin risk settings, what-if simulation, and bulk CSV/XLSX import

---

## Roadmap

- **Now (Built):** Complete **5-role** UMS & Early Warning platform (`STUDENT`, `MENTOR`, `TEACHER`, `HOD`, `ADMIN`), 7-type CSV/XLSX import centre, lecture-wise + aggregate attendance engine, configurable 4-factor risk engine with what-if simulation, A-to-Z Student 360° profiles + PDF report export, UMC & Discipline tracker, two-way Mentor/HOD meeting requests, assigned tasks & scoped faculty notes, 30/60/90-day matched-control impact analysis, DB rate limiting, and immutable audit logging.
- **Next:** Verified custom sending domain in Resend, automated ERP/LMS sync connectors, and institutional SSO.
- **Later:** Guardian portal view (with student consent) and calibrated multi-semester ML risk weights trained on historical `StudentOutcome` data.

---

## Limitations and Honest Notes

- **Resend Sandbox:** Until a custom domain is verified in Resend, sandbox emails only deliver to the Resend account owner's verified address.
- **Model Validation Needs Real Outcomes:** `/admin/validation` evaluates accuracy/precision/recall against `StudentOutcome` rows (`PASS`, `FAIL`, `DROPOUT`), requiring historical institutional outcomes for calibration.
- **Impact Is Association, Not Causal Proof:** Matched comparison groups mitigate *regression to the mean* and department confounding, but observational matching is not a randomized controlled trial.

---

## Contributing, License & Author

- **Contributing:** Follow [PROJECT_RULES.md](file:///c:/Projects/academic-risk-radar/PROJECT_RULES.md) (enforce server-side `lib/permissions.ts` and `AuditLog`, preserve locked Obsidian + Pastel Bento tokens, and verify `npm test` and `npm run build` pass).
- **License:** _[Add your institution or open-source license here, e.g. MIT]_
- **Author:** _[Add author / team name]_
