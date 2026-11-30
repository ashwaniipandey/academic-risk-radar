"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Heart,
  Plus,
  Radar,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  LimeSquiggle3D,
  PinkCapsule3D,
} from "@/components/landing/hero-3d-shapes";
import { HeroIllustration } from "@/components/landing/hero-illustration";

export interface HeroBentoProps {
  ctaHref?: string;
  ctaLabel?: string;
}

const FACTOR_TILES = [
  { label: "Attendance", dot: "bg-[#FF8C73]", rotate: -10, delay: 0.1 },
  { label: "Marks", dot: "bg-[#C8B6FF]", rotate: 12, delay: 0.18 },
  { label: "Trend", dot: "bg-[#FFD6EE]", rotate: -14, delay: 0.26 },
  { label: "Impact", dot: "bg-emerald-400", rotate: 8, delay: 0.34 },
] as const;

export function HeroBento({
  ctaHref = "/login",
  ctaLabel = "Login to Portal",
}: HeroBentoProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="hero-heading"
      className="bg-[#000000] text-white"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8 pt-8 pb-16 sm:pt-12 sm:pb-24">
        {/* Top Hero Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-10 sm:mb-12">
          <div className="lg:col-span-8">
            <h1
              id="hero-heading"
              className="font-display font-semibold text-white text-4xl sm:text-5xl lg:text-[60px] leading-[1.08] tracking-tight"
            >
              <span className="sr-only">
                Spot academic risk early. Support every student in time.
              </span>
              <span aria-hidden="true" className="block">
                Spot academic risk <PinkCapsule3D /> early.
              </span>
              <span aria-hidden="true" className="block mt-1">
                Support every <LimeSquiggle3D /> student in time.
              </span>
            </h1>

            <p className="mt-6 text-xs sm:text-sm text-white/60 leading-snug">
              From Raw Attendance
              <span className="block text-white font-semibold">
                to Timely Support
              </span>
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:pt-3">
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
            <p className="mt-3 text-sm text-white/75 lg:text-right">
              Explainable Risk Engine,
              <span className="block text-white font-semibold">
                Zero Black Boxes.
              </span>
            </p>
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
              className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
              fill="none"
            >
              <motion.path
                d="M-10 140 C 60 60, 150 155, 270 40"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={
                  prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                }
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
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
                <Heart className="h-3.5 w-3.5" />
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
                    className="bg-white text-[#09090B] rounded-2xl px-3 py-3 shadow-md border border-black/5 flex flex-col items-start gap-1.5 cursor-default select-none"
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${tile.dot}`} />
                    <span className="font-display text-xs font-bold">
                      {tile.label}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
