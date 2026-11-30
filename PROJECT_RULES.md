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
- Single locked dark Obsidian + Pastel Bento aesthetic (no light/dark toggle): pitch black `#000000` / obsidian `#09090B` canvas, pure white `#FFFFFF` landing bento cards, elevated charcoal `#131318` dashboard cards, and pastel accents — Butter-Lime `#ECF59B` (primary accent), Blush Pink `#FFD6EE`, Lavender `#C8B6FF`, Warm Yellow `#FDE68A`, Soft Coral `#FF8C73`.
- Typography: `Plus Jakarta Sans` (bold geometric display headings), `Inter` (body), and `Geist Mono` (numbers/code) via `next/font/google`.
- Motion & assets: `framer-motion` spring animations and CSS 3D perspective allowed, always respecting `prefers-reduced-motion`. No external images, scripts, or CDN assets (must comply with CSP).
- Risk colours: Low (`#4ADE80`), Medium (`#FBBF24`), High (`#FF6B6B`), always paired with explicit text labels (`Low Risk`, `Medium Risk`, `High Risk`).
- Layout: left sidebar + top header, responsive across viewports.
- Every screen must include loading, empty, and error states, and follow accessibility best practices.

## Workflow
- Do only the requested step. Keep code simple.
- After each step, `npm run build` and `npm test` must pass.
- Reply with a short summary (max 8 lines), no long explanations.
