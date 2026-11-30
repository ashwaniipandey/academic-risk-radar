"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ClipboardList,
  Database,
  GitCompareArrows,
  Grid3X3,
  ShieldCheck,
} from "lucide-react";

const BENTO_FEATURES = [
  {
    icon: Activity,
    bg: "bg-[#ECF59B]",
    title: "Explainable risk score",
    description:
      "Weighted breakdown of attendance, internal marks, assignments, and trend with plain-language reasons.",
  },
  {
    icon: ClipboardList,
    bg: "bg-[#FFD6EE]",
    title: "Mentor intervention workflow",
    description:
      "Log meetings, track action checklists, separate private vs shared notes, and escalate to HODs.",
  },
  {
    icon: Grid3X3,
    bg: "bg-[#C8B6FF]",
    title: "Department heatmaps",
    description:
      "Semester × subject attendance grids that pinpoint weak courses in one click.",
  },
  {
    icon: GitCompareArrows,
    bg: "bg-[#FF8C73]",
    title: "Measured intervention impact",
    description:
      "Before/after risk change compared against matched same-department control students.",
  },
  {
    icon: Database,
    bg: "bg-[#FDE68A]",
    title: "Bulk CSV & Excel import",
    description:
      "Dry-run preview, column mapping, error reports, and source tagging (DEMO, UCI, institutional).",
  },
  {
    icon: ShieldCheck,
    bg: "bg-[#86EFAC]",
    title: "Audit log & student privacy",
    description:
      "Server-enforced RBAC, access transparency logs, self-export, and anonymised deletion requests.",
  },
] as const;

const STEPS = [
  {
    num: "01",
    badgeBg: "bg-[#ECF59B]",
    title: "Import data",
    description:
      "Admins upload subjects, enrollments, and periodic marks/attendance via CSV or Excel.",
  },
  {
    num: "02",
    badgeBg: "bg-[#FFD6EE]",
    title: "Nightly risk calculation",
    description:
      "Transparent rule-based engine scores every student and flags trend drops.",
  },
  {
    num: "03",
    badgeBg: "bg-[#C8B6FF]",
    title: "Mentor acts early",
    description:
      "High-risk alerts trigger mentoring meetings, checklists, and HOD escalations.",
  },
  {
    num: "04",
    badgeBg: "bg-[#FF8C73]",
    title: "Impact is measured",
    description:
      "30/60/90-day risk changes are compared against matched students to verify what works.",
  },
] as const;

export function WorkflowBento() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <div className="bg-[#000000] text-white border-t border-white/5">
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
                whileHover={prefersReducedMotion ? undefined : { y: -5 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 22,
                  delay: prefersReducedMotion ? 0 : idx * 0.05,
                }}
                className="bg-[#111116] border border-white/10 rounded-[26px] p-6 hover:border-[#ECF59B]/40 transition-colors flex flex-col gap-4"
              >
                <span
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${feat.bg} text-black shadow-sm`}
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
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Part B: How it works */}
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-8 max-w-[1380px] mx-auto border-t border-white/5"
      >
        <div className="max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight"
          >
            How it works
          </h2>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
          {STEPS.map((step, idx) => (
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
              className="bg-[#111116] border border-white/10 rounded-[26px] p-6 relative flex flex-col gap-4"
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${step.badgeBg} text-black font-mono text-xs font-bold`}
              >
                {step.num}
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-base text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-white/65 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      </section>
    </div>
  );
}
