"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  Plus,
  Radar,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  RadarDisc3D,
  SignalBars3D,
} from "@/components/landing/hero-3d-shapes";
import { HeroIllustration } from "@/components/landing/hero-illustration";

export interface HeroBentoProps {
  ctaHref?: string;
  ctaLabel?: string;
}

const LINE_1 = "Early Warning";
const LINE_2 = "Platform";

const FACTOR_TILES = [
  { label: "Attendance", metric: "35% wt", dot: "bg-[#FF8C73]", rotate: -10, delay: 0.1 },
  { label: "Marks", metric: "30% wt", dot: "bg-[#C8B6FF]", rotate: 12, delay: 0.18 },
  { label: "Trend", metric: "15% wt", dot: "bg-[#FFD6EE]", rotate: -14, delay: 0.26 },
  { label: "Impact", metric: "30/60/90d", dot: "bg-emerald-400", rotate: 8, delay: 0.34 },
] as const;

function HeroDisplayLine({
  text,
  lineIndex,
  baseDelay,
  reduced,
}: {
  text: string;
  lineIndex: number;
  baseDelay: number;
  reduced: boolean;
}) {
  let charCursor = 0;

  return (
    <span aria-hidden="true" className="block">
      {text.split(" ").map((word, wordIdx, words) => (
        <span
          key={`${lineIndex}-w-${wordIdx}`}
          className={`inline-block whitespace-nowrap ${
            wordIdx < words.length - 1 ? "mr-[0.24em]" : ""
          }`}
        >
          {word.split("").map((char, idx) => {
            const globalIdx = charCursor++;
            const key = `${lineIndex}-${wordIdx}-${idx}`;

            if (reduced) {
              return (
                <span key={key} className="inline-block">
                  {char}
                </span>
              );
            }

            return (
              <motion.span
                key={key}
                initial={{ y: 32, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                whileHover={{ y: -5 }}
                transition={{
                  type: "spring",
                  stiffness: 240,
                  damping: 18,
                  delay: baseDelay + globalIdx * 0.025,
                }}
                className="inline-block"
              >
                {char}
              </motion.span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

export function HeroBento({
  ctaHref = "/login",
  ctaLabel = "Login to Portal",
}: HeroBentoProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-transparent text-white"
    >
      <div className="relative z-10 mx-auto max-w-[1380px] px-4 sm:px-8 pt-8 pb-16 sm:pt-12 sm:pb-20">
        {/* Top Hero Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end mb-10 sm:mb-12">
          {/* Left Column */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="inline-flex items-center gap-2.5 rounded-full bg-[#121218]/90 border border-white/12 px-3.5 py-1.5 mb-5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full bg-[#ECF59B] shadow-[0_0_8px_#ECF59B] ${
                  prefersReducedMotion ? "" : "animate-pulse"
                }`}
              />
              <span className="font-mono text-[11px] tracking-wide text-white/75">
                SCAN · 35/30/20/15
              </span>
              <span className="text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] tracking-wide text-white/55">
                ACADEMIC RISK RADAR
              </span>
            </div>

            <h1
              id="hero-heading"
              className="font-display font-extrabold text-white tracking-[-0.04em] leading-[0.95] text-5xl sm:text-6xl lg:text-[72px] xl:text-[84px] select-none"
            >
              <span className="sr-only">Early Warning Platform</span>
              <HeroDisplayLine
                text={LINE_1}
                lineIndex={0}
                baseDelay={0}
                reduced={prefersReducedMotion}
              />
              <HeroDisplayLine
                text={LINE_2}
                lineIndex={1}
                baseDelay={0.18}
                reduced={prefersReducedMotion}
              />
            </h1>

            <p className="mt-4 sm:mt-5 max-w-2xl font-display font-medium text-lg sm:text-xl lg:text-[22px] leading-[1.4] tracking-[-0.015em] text-white/80">
              <span className="sr-only">
                Spot academic risk early. Support every student in time.
              </span>
              <span aria-hidden="true">
                Spot academic risk <RadarDisc3D size="sm" /> early. Support every{" "}
                <SignalBars3D size="sm" /> student in time.
              </span>
            </p>

            <p className="mt-3 flex flex-wrap items-center gap-2 text-xs font-mono text-white/45">
              <span>From Raw Attendance</span>
              <span aria-hidden="true">&rarr;</span>
              <span className="text-white/85">
                Timely Mentoring &amp; Measured Impact
              </span>
            </p>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 xl:col-span-3 flex flex-col items-start lg:items-end justify-end gap-4">
            <div className="flex flex-col items-start lg:items-end">
              <div className="flex items-center gap-2.5" aria-hidden="true">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD6EE] text-black shadow-sm">
                  <Radar className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ECF59B] text-black shadow-sm">
                  <Sparkles className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C8B6FF] text-black shadow-sm">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-xs sm:text-sm text-white/70 lg:text-right">
                Explainable Risk Engine,
                <span className="block text-white font-semibold">
                  Zero Black Boxes.
                </span>
              </p>
            </div>

            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion ? undefined : { y: [0, -4, 0] }
              }
              transition={{
                duration: 4.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="bg-[#121218]/90 border border-white/15 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xl w-full sm:w-auto lg:min-w-[235px]"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 font-mono text-[10px] tracking-wider text-white/90">
                  <span
                    className={`h-2 w-2 rounded-full bg-[#FF6B6B] shadow-[0_0_8px_#FF6B6B] ${
                      prefersReducedMotion ? "" : "animate-pulse"
                    }`}
                  />
                  HIGH RISK ALERT
                </span>
                <svg viewBox="0 0 28 16" className="h-3.5 w-6 shrink-0" fill="none">
                  <rect x="1" y="9" width="4" height="7" rx="1" fill="#4ADE80" fillOpacity="0.7" />
                  <rect x="8" y="6" width="4" height="10" rx="1" fill="#FBBF24" fillOpacity="0.85" />
                  <rect x="15" y="4" width="4" height="12" rx="1" fill="#FF8C73" />
                  <rect x="22" y="1" width="4" height="15" rx="1" fill="#FF6B6B" />
                </svg>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-4 text-[11px] font-mono">
                <span className="text-white/55">Mentor Notified</span>
                <span className="text-[#ECF59B]">30/60/90d Impact</span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* 3-Card Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          {/* Left Card: Blush Pink */}
          <motion.div
            whileHover={prefersReducedMotion ? undefined : { y: -6 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="lg:col-span-3 bg-[#FFD6EE] text-[#09090B] rounded-[28px] p-6 relative overflow-hidden min-h-[290px] flex flex-col justify-between"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 260 180"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-65"
              fill="none"
            >
              <circle cx="220" cy="40" r="54" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
              <circle cx="220" cy="40" r="96" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="4 4" />
              <circle cx="220" cy="40" r="142" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.2" />
              <motion.path
                d="M12 138 L66 116 L108 124 L158 84 L212 92 L254 48"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={
                  prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                }
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
              <circle cx="158" cy="84" r="3.5" fill="#FFFFFF" />
              <circle cx="212" cy="92" r="3.5" fill="#FFFFFF" />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-white pl-1.5 pr-3.5 py-1 shadow-sm">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ECF59B] text-black">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold">Explainable Model</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black shadow-sm"
              >
                <Activity className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="relative z-10 pt-8">
              <h2 className="font-display font-bold text-xl leading-snug">
                Transparent Signals Fuel Every Intervention
              </h2>
              <p className="mt-2 text-xs text-black/70 leading-relaxed">
                Attendance, internal marks, assignments and trend — weighted
                openly.
              </p>
            </div>
          </motion.div>

          {/* Center Card: Tall Pure White */}
          <div className="lg:col-span-6 bg-white text-[#09090B] rounded-[32px] relative overflow-hidden shadow-2xl flex flex-col justify-between lg:min-h-[410px]">
            <div className="p-6 sm:p-7 pb-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-mono text-black/50">
                  — Early Warning Portal —
                </span>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-black/15 text-black"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <h2 className="font-display font-bold text-2xl sm:text-[28px] leading-[1.15] tracking-tight max-w-md">
                  Turning Student Data Into Early Support
                </h2>

                <Link
                  href={ctaHref}
                  className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white hover:bg-[#ECF59B] transition-colors pl-4 pr-1.5 py-1.5 text-sm font-semibold text-black shrink-0 self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
                >
                  <span>{ctaLabel}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/15 bg-white">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </div>

            <HeroIllustration />
          </div>

          {/* Right Column: Action Pill + Butter-Lime Card */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <a
              href="#how-it-works"
              className="self-start lg:self-center inline-flex items-center gap-2.5 bg-[#ECF59B] hover:bg-white text-black font-semibold text-sm rounded-full pl-2 pr-5 py-2 transition-colors shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-black">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>See how it works</span>
            </a>

            <div className="bg-[#ECF59B] text-[#09090B] rounded-[28px] p-5 relative overflow-hidden min-h-[240px] flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg">Risk Factors</h2>
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-black shadow-sm"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="relative flex-1 mt-4 grid grid-cols-2 gap-3 items-center py-2">
                {FACTOR_TILES.map((tile) => (
                  <motion.div
                    key={tile.label}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1, y: 0, rotate: 0 }
                        : { opacity: 0, y: -28, rotate: tile.rotate }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      rotate: prefersReducedMotion ? 0 : tile.rotate,
                    }}
                    whileHover={
                      prefersReducedMotion
                        ? undefined
                        : { rotate: 0, scale: 1.08, y: -4 }
                    }
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 15,
                      delay: prefersReducedMotion ? 0 : tile.delay,
                    }}
                    className="bg-white text-[#09090B] rounded-2xl px-3 py-2.5 shadow-md border border-black/5 flex flex-col items-start gap-1 cursor-default select-none"
                  >
                    <div className="w-full flex items-center justify-between gap-1">
                      <span className={`h-2.5 w-2.5 rounded-full ${tile.dot}`} />
                      <span className="font-mono text-[10px] text-black/50">
                        {tile.metric}
                      </span>
                    </div>
                    <span className="font-display text-xs font-bold">
                      {tile.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Clean Bottom Editorial Strip */}
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-white/55 max-w-xl leading-relaxed">
            &lt;&lt; At Academic Risk Radar,{" "}
            <span className="text-white font-semibold">
              we believe in spotting struggle early
            </span>{" "}
            so every mentor can act before failure happens. &gt;&gt;
          </p>

          <Link
            href={ctaHref}
            className="bg-[#ECF59B] hover:bg-white text-black font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-full transition-colors inline-flex items-center gap-2 self-start sm:self-auto shadow-[0_0_24px_rgba(236,245,155,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <span>Get Started</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
