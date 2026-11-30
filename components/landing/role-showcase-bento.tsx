"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Eye,
  FileSpreadsheet,
  FileText,
  Flame,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

interface RoleCardData {
  num: string;
  role: string;
  tagline: string;
  pastel: string;
  offsetClass: string;
  heightClass: string;
  ctaLabel: string;
  stickers: {
    left: { label: string; icon: React.ComponentType<{ className?: string }> };
    bottomLeft: string;
    bottomCenter: string;
    right: { label: string; icon: React.ComponentType<{ className?: string }> };
  };
  mobileChips: readonly string[];
}

const ROLE_CARDS: readonly RoleCardData[] = [
  {
    num: "01",
    role: "Student",
    tagline: "Clear guidance, action checklists, and full data transparency.",
    pastel: "#ECF59B",
    offsetClass: "lg:mt-16",
    heightClass: "min-h-[240px] lg:min-h-[260px]",
    ctaLabel: "Login as Student",
    stickers: {
      left: { label: "Attendance Calc", icon: Activity },
      bottomLeft: "#1 Supportive",
      bottomCenter: "Action Checklist",
      right: { label: "Who Viewed Me", icon: Eye },
    },
    mobileChips: ["Attendance Calc", "Action Checklist", "Who Viewed Me"],
  },
  {
    num: "02",
    role: "Mentor",
    tagline: "Prioritised mentee queues, structured notes, and timely escalations.",
    pastel: "#C8B6FF",
    offsetClass: "lg:mt-0",
    heightClass: "min-h-[260px] lg:min-h-[340px]",
    ctaLabel: "Login as Mentor",
    stickers: {
      left: { label: "Student 360", icon: Sparkles },
      bottomLeft: "Private Notes",
      bottomCenter: "Meetings & Plans",
      right: { label: "HOD Escalation", icon: ShieldAlert },
    },
    mobileChips: ["Student 360", "Private Notes", "Meetings & Plans", "HOD Escalation"],
  },
  {
    num: "03",
    role: "HOD",
    tagline: "Department heatmaps, unattended queues, and matched impact.",
    pastel: "#FDE68A",
    offsetClass: "lg:mt-20",
    heightClass: "min-h-[260px] lg:min-h-[310px]",
    ctaLabel: "Login as HOD",
    stickers: {
      left: { label: "Dept Heatmap", icon: Flame },
      bottomLeft: "14d Unattended",
      bottomCenter: "Impact vs Control",
      right: { label: "PDF Reports", icon: FileText },
    },
    mobileChips: ["Dept Heatmap", "14d Unattended", "Impact vs Control", "PDF Reports"],
  },
  {
    num: "04",
    role: "Admin",
    tagline: "What-if risk tuning, CSV/XLSX imports, audits, and privacy governance.",
    pastel: "#FFD6EE",
    offsetClass: "lg:mt-12",
    heightClass: "min-h-[240px] lg:min-h-[250px]",
    ctaLabel: "Login as Admin",
    stickers: {
      left: { label: "What-If Risk", icon: TrendingUp },
      bottomLeft: "CSV/XLSX Import",
      bottomCenter: "Audit & Privacy",
      right: { label: "Model Validation", icon: ClipboardCheck },
    },
    mobileChips: ["What-If Risk", "CSV/XLSX Import", "Audit & Privacy"],
  },
];

const HEADER_ROLE_CIRCLES = [
  { letter: "S", bg: "bg-[#ECF59B]" },
  { letter: "M", bg: "bg-[#C8B6FF]" },
  { letter: "H", bg: "bg-[#FDE68A]" },
  { letter: "A", bg: "bg-[#FFD6EE]" },
] as const;

export function RoleShowcaseBento() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  function handlePrev() {
    setActiveIndex((prev) =>
      prev === null ? ROLE_CARDS.length - 1 : (prev - 1 + ROLE_CARDS.length) % ROLE_CARDS.length
    );
  }

  function handleNext() {
    setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % ROLE_CARDS.length));
  }

  return (
    <section
      id="roles"
      aria-labelledby="roles-heading"
      className="scroll-mt-24 bg-transparent text-white py-20 sm:py-28 px-4 sm:px-8 relative overflow-x-clip border-t border-white/[0.04]"
    >
      <div className="mx-auto max-w-[1380px]">
        {/* Top Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10 sm:mb-14">
          <div className="flex items-center gap-2.5">
            <span className="bg-[#ECF59B] text-black font-semibold text-sm px-5 py-2 rounded-full">
              Explore
            </span>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Highlight previous role"
              className="w-9 h-9 rounded-full bg-[#ECF59B] hover:bg-white text-black flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Highlight next role"
              className="w-9 h-9 rounded-full bg-[#ECF59B] hover:bg-white text-black flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center -space-x-2" aria-hidden="true">
              {HEADER_ROLE_CIRCLES.map((item) => (
                <span
                  key={item.letter}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#000000] text-xs font-bold text-black ${item.bg}`}
                >
                  {item.letter}
                </span>
              ))}
            </span>
            <p className="text-xs text-white/70 leading-snug">
              <span className="block text-white font-semibold">
                4 dedicated portals
              </span>
              scoped by server RBAC
            </p>
          </div>
        </div>

        {/* Staggered 4-Card Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-5 items-start py-6 lg:py-10">
          {ROLE_CARDS.map((card, idx) => {
            const isExpanded = hoveredIndex === idx || activeIndex === idx;
            const LeftIcon = card.stickers.left.icon;
            const RightIcon = card.stickers.right.icon;

            return (
              <div
                key={card.role}
                className={`relative ${card.offsetClass} ${isExpanded ? "z-30" : "z-10"}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                {/* 4 Pop-Out Tilted Mini-Cards / Sticker Badges (Desktop) */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none"
                >
                  {/* Top/Mid-Left mini preview card */}
                  <motion.div
                    initial={false}
                    animate={
                      isExpanded
                        ? prefersReducedMotion
                          ? { opacity: 1, scale: 1, x: -24, y: 8, rotate: 0 }
                          : { opacity: 1, scale: 1, x: -44, y: 12, rotate: -12 }
                        : { opacity: 0, scale: 0.65, x: 0, y: 0, rotate: 0 }
                    }
                    transition={{ type: "spring", stiffness: 280, damping: 18 }}
                    className="absolute top-12 left-0 z-40 bg-white text-[#09090B] border border-black/10 rounded-2xl p-2.5 shadow-xl flex items-center gap-2 whitespace-nowrap"
                  >
                    <span
                      style={{ backgroundColor: card.pastel }}
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-black"
                    >
                      <LeftIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold">
                      {card.stickers.left.label}
                    </span>
                  </motion.div>

                  {/* Bottom-Left tilted bold sticker */}
                  <motion.div
                    initial={false}
                    animate={
                      isExpanded
                        ? prefersReducedMotion
                          ? { opacity: 1, scale: 1, x: -12, y: 34, rotate: 0 }
                          : { opacity: 1, scale: 1, x: -18, y: 46, rotate: 12 }
                        : { opacity: 0, scale: 0.65, x: 0, y: 0, rotate: 0 }
                    }
                    transition={{ type: "spring", stiffness: 280, damping: 18, delay: 0.03 }}
                    className="absolute bottom-2 left-2 z-40 bg-white text-[#09090B] border border-black/10 rounded-2xl px-3 py-2 shadow-xl whitespace-nowrap"
                  >
                    <span className="block text-xs font-bold">
                      {card.stickers.bottomLeft}
                    </span>
                    <span
                      style={{ backgroundColor: card.pastel }}
                      className="mt-1 block h-1 w-8 rounded-full"
                    />
                  </motion.div>

                  {/* Bottom-Center compact pill */}
                  <motion.div
                    initial={false}
                    animate={
                      isExpanded
                        ? prefersReducedMotion
                          ? { opacity: 1, scale: 1, x: 20, y: 34, rotate: 0 }
                          : { opacity: 1, scale: 1, x: 24, y: 42, rotate: -7 }
                        : { opacity: 0, scale: 0.65, x: 0, y: 0, rotate: 0 }
                    }
                    transition={{ type: "spring", stiffness: 280, damping: 18, delay: 0.05 }}
                    className="absolute bottom-1 right-10 z-40 bg-white/95 text-[#09090B] border border-black/10 rounded-full px-3 py-1.5 shadow-lg flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-[11px] font-semibold">
                      {card.stickers.bottomCenter}
                    </span>
                  </motion.div>

                  {/* Mid-Right tilted mini preview card */}
                  <motion.div
                    initial={false}
                    animate={
                      isExpanded
                        ? prefersReducedMotion
                          ? { opacity: 1, scale: 1, x: 28, y: -4, rotate: 0 }
                          : { opacity: 1, scale: 1, x: 46, y: -6, rotate: 11 }
                        : { opacity: 0, scale: 0.65, x: 0, y: 0, rotate: 0 }
                    }
                    transition={{ type: "spring", stiffness: 280, damping: 18, delay: 0.04 }}
                    className="absolute top-1/2 -translate-y-1/2 right-0 z-40 bg-white text-[#09090B] border border-black/10 rounded-2xl p-2.5 shadow-xl flex items-center gap-2 whitespace-nowrap"
                  >
                    <span
                      style={{ backgroundColor: card.pastel }}
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-black"
                    >
                      <RightIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold">
                      {card.stickers.right.label}
                    </span>
                  </motion.div>
                </div>

                {/* Main Role Card */}
                <motion.div
                  onClick={() =>
                    setActiveIndex((prev) => (prev === idx ? null : idx))
                  }
                  animate={{
                    backgroundColor: isExpanded ? card.pastel : "#FFFFFF",
                    scale: isExpanded && !prefersReducedMotion ? 1.03 : 1,
                    y: isExpanded && !prefersReducedMotion ? -6 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  className={`relative z-20 text-[#09090B] rounded-[26px] p-6 ${card.heightClass} flex flex-col justify-between shadow-xl cursor-pointer`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display font-bold text-2xl tracking-tight">
                        {card.role}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-black/70 leading-relaxed">
                        {card.tagline}
                      </p>
                    </div>

                    <span
                      style={{
                        backgroundColor: isExpanded ? "#FFFFFF" : card.pastel,
                      }}
                      className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full font-mono text-xs font-bold text-black shadow-sm transition-colors"
                    >
                      {card.num}
                    </span>
                  </div>

                  {/* Mobile/Tablet concise capability chips */}
                  <div className="lg:hidden mt-4 flex flex-wrap gap-1.5">
                    {card.mobileChips.map((chip) => (
                      <span
                        key={chip}
                        className="rounded-full bg-black/5 border border-black/10 px-2.5 py-1 text-[11px] font-medium text-[#09090B]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-2 pt-2">
                    <Link
                      href="/login"
                      onFocus={() => setHoveredIndex(idx)}
                      onBlur={() => setHoveredIndex(null)}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-semibold text-[#09090B] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded"
                    >
                      {card.ctaLabel}
                    </Link>

                    <motion.div
                      animate={{
                        opacity: isExpanded ? 1 : 0.75,
                        scale: isExpanded && !prefersReducedMotion ? 1.05 : 1,
                      }}
                      transition={{ duration: 0.2 }}
                    >
                      <Link
                        href="/login"
                        aria-label={`${card.ctaLabel} arrow`}
                        onFocus={() => setHoveredIndex(idx)}
                        onBlur={() => setHoveredIndex(null)}
                        onClick={(e) => e.stopPropagation()}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-black/10 text-black shadow-sm hover:bg-[#09090B] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </motion.div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Bottom Editorial Heading Row */}
        <div className="mt-14 sm:mt-16 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-white/50 tracking-wide">
              &lt;&lt; Spot · Support · Measure · Protect &gt;&gt;
            </p>
            <h2
              id="roles-heading"
              className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight mt-2"
            >
              Built for every role
            </h2>
            <p className="mt-2 text-sm sm:text-base text-white/60">
              One campus platform, tailored permissions.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {[
              { icon: ShieldCheck, bg: "bg-[#C8B6FF]", label: "Jump to privacy RBAC" },
              { icon: Lock, bg: "bg-[#FFD6EE]", label: "Jump to privacy notes" },
              { icon: BarChart3, bg: "bg-[#ECF59B]", label: "Jump to privacy audit" },
            ].map((chip) => {
              const Icon = chip.icon;
              return (
                <a
                  key={chip.label}
                  href="#privacy"
                  aria-label={chip.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${chip.bg} text-black hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
