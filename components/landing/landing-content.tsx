import Link from "next/link";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  Eye,
  FileCheck2,
  GitCompareArrows,
  Grid3X3,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { HeroIllustration } from "@/components/landing/hero-illustration";

const PROBLEM_SOLUTION_CARDS = [
  {
    title: "Problem",
    description: "Struggle is noticed only after failure or dropout.",
  },
  {
    title: "Early warning",
    description:
      "Explainable risk score from attendance, marks, assignments and trend.",
  },
  {
    title: "Action",
    description:
      "Mentors intervene, and the platform measures what actually helped.",
  },
] as const;

const FEATURES = [
  {
    icon: Activity,
    title: "Explainable risk score",
    description:
      "Weighted score built from attendance, internal marks, assignments, and trend with plain-language reasons.",
  },
  {
    icon: ClipboardList,
    title: "Mentor intervention workflow",
    description:
      "Log counselling sessions, shared and private notes, action-item checklists, follow-ups, and escalations.",
  },
  {
    icon: Grid3X3,
    title: "Department heatmaps",
    description:
      "Semester-by-subject attendance heatmaps and unattended-case queues scoped strictly to each department.",
  },
  {
    icon: GitCompareArrows,
    title: "Intervention impact vs comparison group",
    description:
      "Compare 30, 60, and 90-day risk changes against matched peers from the same department.",
  },
  {
    icon: Database,
    title: "Bulk data import",
    description:
      "CSV and Excel upload wizard with column mapping, dry-run validation, and source-tagged records.",
  },
  {
    icon: ShieldCheck,
    title: "Audit log and privacy controls",
    description:
      "Full read/write audit trail, retention schedules, data exports, and student deletion requests.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Import data",
    description: "Administrators import students, subjects, and academic records.",
  },
  {
    step: "2",
    title: "Risk is calculated nightly",
    description: "Scores and plain-language reasons update from configured rules.",
  },
  {
    step: "3",
    title: "Mentor gets alerted and acts",
    description: "Mentors schedule meetings, assign tasks, or escalate to HOD.",
  },
  {
    step: "4",
    title: "Impact is measured",
    description: "Outcomes are compared at 30, 60, and 90 days against peers.",
  },
] as const;

const ROLE_CARDS = [
  {
    role: "Student",
    bullets: [
      "View risk trend, plain-language reasons, and supportive suggestions",
      "Track action items, upcoming meetings, and shared mentor notes",
      "Use attendance calculator, data export, and privacy view log",
    ],
  },
  {
    role: "Mentor",
    bullets: [
      "Monitor assigned mentees with overdue follow-up and risk flags",
      "Record interventions, action plans, and bulk student reminders",
      "Escalate high-need cases directly to HOD or counselling",
    ],
  },
  {
    role: "HOD",
    bullets: [
      "Track department risk distribution, trends, and attendance heatmaps",
      "Review mentor workload and unattended high-risk cases",
      "Respond to escalations and download monthly department PDF reports",
    ],
  },
  {
    role: "Admin",
    bullets: [
      "Manage users, mentor assignments, invites, and CSV/Excel imports",
      "Tune risk weights with what-if simulation and model validation",
      "Inspect audit logs, job health, privacy requests, and institution reports",
    ],
  },
] as const;

const PRIVACY_POINTS = [
  {
    icon: Lock,
    title: "Server-enforced role access",
    description:
      "Every route and server action checks session role, department, and mentor assignment on the server.",
  },
  {
    icon: FileCheck2,
    title: "Complete audit log",
    description:
      "Student data reads, exports, and administrative changes are recorded in an immutable audit log.",
  },
  {
    icon: Eye,
    title: "Students see who viewed their data",
    description:
      "Each student has a dedicated privacy page showing who accessed their profile and when.",
  },
  {
    icon: BarChart3,
    title: "Private vs shared notes & data rights",
    description:
      "Private mentor notes are never exposed to students; JSON/CSV data export and deletion requests are built in.",
  },
] as const;

export function LandingContent() {
  return (
    <>
      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section
          aria-labelledby="hero-heading"
          className="border-b border-border bg-secondary/20"
        >
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-20">
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                University Early-Warning &amp; Mentoring Portal
              </p>
              <h1
                id="hero-heading"
                className="text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                Spot academic risk early. Support every student in time.
              </h1>
              <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
                A transparent academic early-warning system that turns attendance,
                marks, and assignment trends into timely mentoring and measurable
                outcomes.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "shadow-[var(--shadow-sm)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
                  )}
                >
                  Login to Portal
                </Link>
                <a
                  href="#how-it-works"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "transition-transform hover:-translate-y-0.5 active:translate-y-0"
                  )}
                >
                  See how it works
                </a>
              </div>
            </div>

            <HeroIllustration />
          </div>
        </section>

        {/* Problem and solution strip */}
        <section
          aria-labelledby="problem-solution-heading"
          className="border-b border-border bg-background py-12"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <h2 id="problem-solution-heading" className="sr-only">
              Problem and solution overview
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {PROBLEM_SOLUTION_CARDS.map((card, idx) => (
                <div
                  key={card.title}
                  className={cn(
                    "card-raised p-5 space-y-2",
                    idx === 1 && "bg-[var(--accent-surface)]"
                  )}
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {card.title}
                  </p>
                  <p className="text-sm text-foreground leading-relaxed">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features grid */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="border-b border-border bg-secondary/30 py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2
                id="features-heading"
                className="text-2xl font-semibold tracking-tight"
              >
                Built for academic intervention, not just reporting
              </h2>
              <p className="text-sm text-muted-foreground">
                Every workflow connects early detection to structured faculty
                support and privacy-first governance.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="card-raised card-hover p-5 space-y-3"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary shadow-[var(--shadow-sm)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h3 className="text-base font-semibold">{feat.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="border-b border-border bg-background py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2
                id="how-it-works-heading"
                className="text-2xl font-semibold tracking-tight"
              >
                How it works
              </h2>
              <p className="text-sm text-muted-foreground">
                From institutional records to verified student recovery in four
                steps.
              </p>
            </div>

            <ol className="relative grid gap-6 md:grid-cols-4">
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-9 left-12 right-12 border-dashed border-t-2 border-border"
              />
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="card-raised relative p-5 space-y-2"
                >
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-[var(--shadow-md)]">
                    {item.step}
                  </span>
                  <h3 className="text-sm font-semibold pt-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Built for every role */}
        <section
          id="roles"
          aria-labelledby="roles-heading"
          className="border-b border-border bg-secondary/30 py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2
                id="roles-heading"
                className="text-2xl font-semibold tracking-tight"
              >
                Built for every role
              </h2>
              <p className="text-sm text-muted-foreground">
                Each account signs in to a focused workspace scoped strictly to
                its responsibilities.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ROLE_CARDS.map((card) => (
                <div
                  key={card.role}
                  className="card-raised card-hover flex flex-col justify-between p-5 space-y-5"
                >
                  <div className="space-y-3">
                    <h3 className="text-base font-semibold">{card.role}</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {card.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-primary mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href="/login"
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Login as {card.role}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy and trust */}
        <section
          id="privacy"
          aria-labelledby="privacy-heading"
          className="border-b border-border bg-background py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2
                id="privacy-heading"
                className="text-2xl font-semibold tracking-tight"
              >
                Privacy and trust by design
              </h2>
              <p className="text-sm text-muted-foreground">
                Academic support requires clear boundaries, transparent access,
                and accountable data handling.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {PRIVACY_POINTS.map((point) => {
                const Icon = point.icon;
                return (
                  <div
                    key={point.title}
                    className="card-raised flex items-start gap-3 p-4"
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary shadow-[var(--shadow-sm)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold">{point.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {point.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final call-to-action */}
        <section aria-labelledby="cta-heading" className="bg-background py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-border/40 bg-[var(--deep-panel)] text-[var(--deep-panel-foreground)] p-8 shadow-[var(--shadow-lg)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2
                  id="cta-heading"
                  className="text-xl font-semibold tracking-tight text-[var(--deep-panel-foreground)]"
                >
                  Ready to enter the portal?
                </h2>
                <p className="text-sm text-[var(--deep-panel-foreground)]/80">
                  Sign in with your university account to access your dashboard.
                </p>
              </div>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "secondary", size: "lg" }),
                  "shadow-[var(--shadow-sm)] transition-transform hover:-translate-y-0.5 active:translate-y-0 bg-white text-primary hover:bg-white/90"
                )}
              >
                Login to Portal
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Academic Risk Radar &middot; Built with ReactJs (Next.js)
            </p>
            <p className="text-xs">
              Demo environment: data is imported by administrators.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-5 text-xs">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground">
              How it works
            </a>
            <a href="#roles" className="hover:text-foreground">
              For each role
            </a>
            <a href="#privacy" className="hover:text-foreground">
              Privacy
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}
