"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  GitCompareArrows,
  Grid3X3,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Tilt3DCard } from "@/components/landing/tilt-3d-card";

const BENTO_FEATURES = [
  {
    icon: Activity,
    bg: "bg-[#ECF59B]",
    accent: "#ECF59B",
    tag: "35 / 30 / 20 / 15 WT",
    title: "Explainable risk score",
    description:
      "Weighted breakdown of attendance, internal marks, assignments, and trend with plain-language reasons.",
  },
  {
    icon: ClipboardList,
    bg: "bg-[#FFD6EE]",
    accent: "#FFD6EE",
    tag: "PRIVATE + SHARED",
    title: "Mentor intervention workflow",
    description:
      "Log meetings, track action checklists, separate private vs shared notes, and escalate to HODs.",
  },
  {
    icon: Grid3X3,
    bg: "bg-[#C8B6FF]",
    accent: "#C8B6FF",
    tag: "SEM × SUBJECT",
    title: "Department heatmaps",
    description:
      "Semester × subject attendance grids that pinpoint weak courses in one click.",
  },
  {
    icon: GitCompareArrows,
    bg: "bg-[#FF8C73]",
    accent: "#FF8C73",
    tag: "MATCHED CONTROL",
    title: "Measured intervention impact",
    description:
      "Before/after risk change compared against matched same-department control students.",
  },
  {
    icon: Database,
    bg: "bg-[#FDE68A]",
    accent: "#FDE68A",
    tag: "DRY-RUN VALIDATED",
    title: "Bulk CSV & Excel import",
    description:
      "Dry-run preview, column mapping, error reports, and source tagging (DEMO, UCI, institutional).",
  },
  {
    icon: ShieldCheck,
    bg: "bg-[#86EFAC]",
    accent: "#86EFAC",
    tag: "IMMUTABLE AUDITLOG",
    title: "Audit log & student privacy",
    description:
      "Server-enforced RBAC, access transparency logs, self-export, and anonymised deletion requests.",
  },
] as const;

const STEPS = [
  {
    num: "01",
    badgeBg: "bg-[#ECF59B]",
    accent: "#ECF59B",
    title: "Import data",
    description:
      "Admins upload subjects, enrollments, and periodic marks/attendance via CSV or Excel.",
  },
  {
    num: "02",
    badgeBg: "bg-[#FFD6EE]",
    accent: "#FFD6EE",
    title: "Nightly risk calculation",
    description:
      "Transparent rule-based engine scores every student and flags trend drops.",
  },
  {
    num: "03",
    badgeBg: "bg-[#C8B6FF]",
    accent: "#C8B6FF",
    title: "Mentor acts early",
    description:
      "High-risk alerts trigger mentoring meetings, checklists, and HOD escalations.",
  },
  {
    num: "04",
    badgeBg: "bg-[#FF8C73]",
    accent: "#FF8C73",
    title: "Impact is measured",
    description:
      "30/60/90-day risk changes are compared against matched students to verify what works.",
  },
] as const;

const IMPORT_FILES = [
  { name: "subjects.csv", meta: "12 courses · UTF-8" },
  { name: "enrollments.csv", meta: "24 pairs · mapped" },
  { name: "records.csv", meta: "Attendance + marks" },
] as const;

const WEIGHT_FACTORS = [
  { label: "Attendance", weight: "35%", barPct: 78, color: "#ECF59B" },
  { label: "Internal Marks", weight: "30%", barPct: 72, color: "#FFD6EE" },
  { label: "Assignments", weight: "20%", barPct: 60, color: "#C8B6FF" },
  { label: "Multi-month Trend", weight: "15%", barPct: 84, color: "#FF8C73" },
] as const;

const MENTOR_TIMELINE = [
  {
    step: "1. High-risk alert dispatched",
    detail: "Mentor dashboard & digest flagged immediately",
    badge: "ALERT",
  },
  {
    step: "2. Meeting & action checklist created",
    detail: "Structured academic targets assigned with due dates",
    badge: "PLAN",
  },
  {
    step: "3. Private notes isolated · Shared plan visible to student",
    detail: "Role-scoped queries block private mentor notes from students",
    badge: "SCOPED",
  },
] as const;

function StageInspectorContent({
  stepIndex,
  reduced,
}: {
  stepIndex: number;
  reduced: boolean;
}) {
  if (stepIndex === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 flex flex-wrap items-center gap-3">
          {IMPORT_FILES.map((file, idx) => (
            <React.Fragment key={file.name}>
              <div className="rounded-2xl border border-white/12 bg-[#17171E] px-4 py-3 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECF59B]/15 text-[#ECF59B]">
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-mono text-xs font-semibold text-white">
                    {file.name}
                  </p>
                  <p className="font-mono text-[10px] text-white/50">
                    {file.meta}
                  </p>
                </div>
              </div>
              {idx < IMPORT_FILES.length - 1 && (
                <ArrowRight
                  className="hidden sm:block h-4 w-4 text-white/30 shrink-0"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#ECF59B]/35 bg-[#ECF59B]/10 p-4 flex items-start gap-3">
          <CheckCircle2
            className="h-5 w-5 text-[#ECF59B] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold text-[#ECF59B]">
              DRY-RUN VALIDATION PASSED
            </p>
            <p className="font-mono text-xs text-white/85">
              Schema validated · 24 rows ready · 0 invalid · Source: DEMO
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (stepIndex === 1) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {WEIGHT_FACTORS.map((f, idx) => (
            <div
              key={f.label}
              className="rounded-2xl border border-white/10 bg-[#17171E] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-white/85">{f.label}</span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: f.color }}
                >
                  {f.weight}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={reduced ? { width: `${f.barPct}%` } : { width: "0%" }}
                  animate={{ width: `${f.barPct}%` }}
                  transition={{
                    duration: reduced ? 0 : 0.55,
                    delay: reduced ? 0 : idx * 0.06,
                    ease: "easeOut",
                  }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: f.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#FFD6EE]/35 bg-[#FFD6EE]/10 p-4 space-y-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#FFD6EE]">
            Explainable Output
          </span>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6B6B]/40 bg-[#FF6B6B]/15 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF6B6B]" />
            <span className="font-mono text-xs font-semibold text-white">
              Composite Score: 74 / 100 · HIGH RISK
            </span>
          </div>
          <p className="text-xs text-white/65 leading-relaxed">
            Weights stored in Settings — mentors see exact contributing metrics.
          </p>
        </div>
      </div>
    );
  }

  if (stepIndex === 2) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {MENTOR_TIMELINE.map((item) => (
          <div
            key={item.step}
            className="rounded-2xl border border-[#C8B6FF]/25 bg-[#17171E] p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#C8B6FF]/15 text-[#C8B6FF]">
                {item.badge}
              </span>
              <Lock className="h-3.5 w-3.5 text-white/35" aria-hidden="true" />
            </div>
            <p className="font-display text-sm font-bold text-white">
              {item.step}
            </p>
            <p className="text-xs text-white/60 leading-relaxed">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-8 space-y-3.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-white">
              Supported cohort (with logged mentoring)
            </span>
            <span className="font-mono font-semibold text-[#4ADE80]">
              -18.4 pts risk change
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={reduced ? { width: "84%" } : { width: "0%" }}
              animate={{ width: "84%" }}
              transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
              className="h-full rounded-full bg-[#4ADE80]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-white/75">
              Matched control group (same dept &amp; baseline risk)
            </span>
            <span className="font-mono font-semibold text-[#FF8C73]">
              -4.2 pts risk change
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={reduced ? { width: "26%" } : { width: "0%" }}
              animate={{ width: "26%" }}
              transition={{
                duration: reduced ? 0 : 0.55,
                delay: reduced ? 0 : 0.1,
                ease: "easeOut",
              }}
              className="h-full rounded-full bg-[#FF8C73]"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 rounded-2xl border border-[#FF8C73]/35 bg-[#FF8C73]/10 p-4 space-y-2">
        <p className="font-mono text-xs font-semibold text-[#FF8C73]">
          30 / 60 / 90-DAY HORIZONS
        </p>
        <p className="text-xs text-white/75 leading-relaxed">
          Evaluates delta against matched peers to account for regression to the
          mean.
        </p>
        <span className="inline-flex items-center rounded-full border border-white/15 bg-[#121218] px-3 py-1 font-mono text-[11px] text-white/85">
          n ≥ 5 privacy guard
        </span>
      </div>
    </div>
  );
}

export function WorkflowBento() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeStep, setActiveStep] = React.useState<number>(0);

  const activeData = STEPS[activeStep];
  const progressPct =
    activeStep === 0
      ? "0%"
      : activeStep === 1
        ? "33.33%"
        : activeStep === 2
          ? "66.67%"
          : "100%";

  return (
    <div className="bg-transparent text-white border-t border-white/[0.04]">
      {/* Part A: Features */}
      <section
        id="features"
        aria-labelledby="features-heading"
        className="scroll-mt-24 py-20 sm:py-28 px-4 sm:px-8 max-w-[1380px] mx-auto"
      >
        <div className="max-w-2xl">
          <span className="bg-white/10 text-[#ECF59B] text-xs font-mono px-3.5 py-1.5 rounded-full inline-block">
            WHY RISK RADAR
          </span>
          <h2
            id="features-heading"
            className="mt-4 font-display font-bold text-3xl sm:text-5xl text-white tracking-tight leading-[1.1]"
          >
            Built for early clarity, not late reports.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {BENTO_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 24 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 22,
                  delay: prefersReducedMotion ? 0 : idx * 0.05,
                }}
              >
                <Tilt3DCard
                  glowColor={feat.accent}
                  className="bg-[#111116]/90 border border-white/10 rounded-[26px] p-6 backdrop-blur-sm group"
                >
                  <div className="h-full flex flex-col justify-between gap-5">
                    <div className="flex flex-col gap-4">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${feat.bg} text-black shadow-sm transition-transform duration-300 ${
                          prefersReducedMotion
                            ? ""
                            : "group-hover:scale-110 group-hover:-rotate-6"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="space-y-2">
                        <h3 className="font-display font-bold text-lg text-white">
                          {feat.title}
                        </h3>
                        <p className="text-sm text-white/65 leading-relaxed">
                          {feat.description}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                      <span className="font-mono text-[11px] tracking-wider text-white/45 group-hover:text-white/75 transition-colors">
                        {feat.tag}
                      </span>
                      <span
                        className="h-1.5 w-1.5 rounded-full opacity-60 group-hover:opacity-100 transition-opacity"
                        style={{ backgroundColor: feat.accent }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Tilt3DCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Part B: Interactive How it works Pipeline */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-8 max-w-[1380px] mx-auto border-t border-white/[0.04]"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="how-it-works-heading"
              className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight"
            >
              How it works
            </h2>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111116]/90 px-3.5 py-1.5 text-xs text-white/75">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full bg-[#ECF59B] ${
                prefersReducedMotion ? "" : "animate-pulse"
              }`}
            />
            Hover or click a stage to inspect
          </span>
        </div>

        <div className="relative mt-10">
          {/* Desktop Connecting Pipeline Track */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-[2px] bg-white/10 pointer-events-none z-0 overflow-hidden rounded-full"
          >
            <motion.div
              animate={{
                width: progressPct,
                backgroundColor: activeData.accent,
              }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.35,
                ease: "easeOut",
              }}
              className="h-full rounded-full"
              style={{
                boxShadow: `0 0 12px ${activeData.accent}`,
              }}
            />
          </div>

          <ol className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((step, idx) => {
              const isActive = activeStep === idx;
              return (
                <motion.li
                  key={step.num}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 24 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    type: "spring",
                    stiffness: 250,
                    damping: 22,
                    delay: prefersReducedMotion ? 0 : idx * 0.08,
                  }}
                  className={isActive ? "opacity-100" : "opacity-80 hover:opacity-100 transition-opacity"}
                >
                  <Tilt3DCard
                    glowColor={step.accent}
                    active={isActive}
                    className={`bg-[#111116]/95 border rounded-[26px] p-6 backdrop-blur-sm ${
                      isActive ? "border-white/25" : "border-white/10"
                    }`}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setActiveStep(idx)}
                      onFocus={() => setActiveStep(idx)}
                      onClick={() => setActiveStep(idx)}
                      aria-pressed={isActive}
                      className="w-full h-full text-left flex flex-col justify-between gap-4 focus-visible:outline-none cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${step.badgeBg} text-black font-mono text-xs font-bold transition-transform duration-300 ${
                            isActive && !prefersReducedMotion ? "scale-110" : ""
                          }`}
                          style={
                            isActive
                              ? { boxShadow: `0 0 16px ${step.accent}66` }
                              : undefined
                          }
                        >
                          {step.num}
                        </span>

                        {isActive && (
                          <span
                            className="font-mono text-[10px] font-semibold tracking-wider px-2.5 py-0.5 rounded-full bg-white/10"
                            style={{ color: step.accent }}
                          >
                            ACTIVE STAGE
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="font-display font-bold text-base text-white">
                          {step.title}
                        </h3>
                        <p className="text-sm text-white/65 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </button>
                  </Tilt3DCard>
                </motion.li>
              );
            })}
          </ol>
        </div>

        {/* Bottom Live Interactive Stage Inspector */}
        <div className="mt-6 rounded-[26px] bg-[#111116]/95 border border-white/12 p-6 sm:p-7 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
            <span className="font-mono text-[11px] uppercase tracking-wider text-white/55">
              Illustrative Pipeline Preview
            </span>
            <span
              className="font-mono text-xs font-semibold px-3 py-1 rounded-full bg-white/[0.06] border border-white/10"
              style={{ color: activeData.accent }}
            >
              Stage {activeData.num} / 04 · {activeData.title}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            >
              <StageInspectorContent
                stepIndex={activeStep}
                reduced={prefersReducedMotion}
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
