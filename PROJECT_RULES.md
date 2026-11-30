# Academic Risk Radar — Project Rules

## Stack
- Framework: Next.js (App Router), TypeScript (strict), Tailwind CSS
- UI & Charts: shadcn/ui, Recharts, next-themes
- Database & ORM: Prisma + Neon Postgres
- Auth, Validation, Email: Auth.js, Zod, Resend
- Testing & Hosting: Vitest, Vercel

## Security & Permissions
- Roles: `STUDENT`, `MENTOR`, `HOD`, `ADMIN`.
- Access scope:
  - `STUDENT`: sees self only.
  - `MENTOR`: sees only assigned students.
  - `HOD`: sees own department only.
  - `ADMIN`: sees all records.
- Enforce permissions in one server helper (`lib/permissions.ts`) used by every route and server action—never only in the UI.
- Log every student-data read and every write in `AuditLog`.

## Data & Domain Rules
- No fake data in code. Data enters only via the admin import module.
- Every imported/domain record has a `source` field (`DEMO`, `UCI`, `LPU`).
- Risk weights and thresholds are stored in the `Setting` table, not hardcoded.
- Student suggestions come from deterministic rules and templates; no external AI for now.

## Design System
- Formal university portal aesthetic: warm cream + deep indigo theme (`#EDE8D0` / `#3730A3` in light mode, `#16141C` / `#8B8AF0` in dark mode), Inter font, structured cards and tables. Gradients and soft layered shadows are allowed in moderation, but the portal must remain formal and readable.
- Light/dark theme toggle in header, persisted across sessions.
- Risk colours: Low (`#2F7D4F` / `#4ADE80`), Medium (`#8A5A12` / `#FBBF24`), High (`#B83232` / `#F87171`), always paired with a text label.
- Layout: left sidebar + top header, responsive across viewports.
- Every screen must include loading, empty, and error states, and follow accessibility best practices.

## Workflow
- Do only the requested step. Keep code simple.
- After each step, `npm run build` and `npm test` must pass.
- Reply with a short summary (max 8 lines), no long explanations.
