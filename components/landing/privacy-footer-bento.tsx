"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Database,
  Eye,
  FileCheck2,
  Lock,
  Radar,
  ShieldCheck,
} from "lucide-react";
import { BrandCubes } from "@/components/landing/brand-cubes";
import { Tilt3DCard } from "@/components/landing/tilt-3d-card";

const PRIVACY_CARDS = [
  {
    icon: Lock,
    bg: "bg-[#C8B6FF]",
    accent: "#C8B6FF",
    title: "Server-enforced RBAC",
    description:
      "Every route and server action verifies role and scope (user.department, assigned mentor, or own session).",
  },
  {
    icon: Eye,
    bg: "bg-[#ECF59B]",
    accent: "#ECF59B",
    title: "Full audit transparency",
    description:
      "Every view, export, and change is written to an immutable AuditLog; students can see who viewed their data.",
  },
  {
    icon: FileCheck2,
    bg: "bg-[#FFD6EE]",
    accent: "#FFD6EE",
    title: "Private vs shared notes",
    description:
      "Mentor private notes are never returned to student queries and never included in emails.",
  },
  {
    icon: Database,
    bg: "bg-[#FDE68A]",
    accent: "#FDE68A",
    title: "Self-export & deletion",
    description:
      "Students can download their own JSON/CSV data and submit admin-reviewed anonymised deletion requests.",
  },
] as const;

export function PrivacyFooterBento() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <>
      {/* Privacy & Trust Section */}
      <section
        id="privacy"
        aria-labelledby="privacy-heading"
        className="scroll-mt-24 py-20 sm:py-24 px-4 sm:px-8 border-t border-white/[0.04] bg-transparent text-white"
      >
        <div className="mx-auto max-w-[1380px]">
          <div className="max-w-2xl">
            <span className="bg-white/10 text-[#ECF59B] text-xs font-mono px-3.5 py-1.5 rounded-full inline-block">
              PRIVACY &amp; GOVERNANCE
            </span>
            <h2
              id="privacy-heading"
              className="mt-4 font-display font-bold text-3xl sm:text-5xl text-white tracking-tight"
            >
              Privacy and trust by design
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-10">
            {PRIVACY_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 20 }
                  }
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 22,
                    delay: prefersReducedMotion ? 0 : idx * 0.06,
                  }}
                >
                  <Tilt3DCard
                    glowColor={card.accent}
                    className="bg-[#111116]/90 border border-white/10 rounded-[26px] p-6 backdrop-blur-sm group"
                  >
                    <div className="flex flex-col gap-4">
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${card.bg} text-black shadow-sm transition-transform duration-300 ${
                          prefersReducedMotion
                            ? ""
                            : "group-hover:scale-110 group-hover:-rotate-6"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="space-y-2">
                        <h3 className="font-display font-bold text-base text-white">
                          {card.title}
                        </h3>
                        <p className="text-sm text-white/65 leading-relaxed">
                          {card.description}
                        </p>
                      </div>
                    </div>
                  </Tilt3DCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Call-to-Action Band */}
      <section
        aria-labelledby="cta-heading"
        className="py-16 sm:py-20 px-4 sm:px-8 bg-transparent"
      >
        <div className="mx-auto max-w-[1380px]">
          <div className="bg-[#ECF59B] text-[#09090B] rounded-[32px] p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 relative overflow-hidden">
            <h2
              id="cta-heading"
              className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight max-w-2xl leading-[1.1]"
            >
              Ready to spot risk before it becomes dropout?
            </h2>

            <Link
              href="/login"
              className="bg-[#09090B] hover:bg-[#18181F] text-white font-semibold text-sm sm:text-base rounded-full pl-6 pr-2.5 py-2.5 inline-flex items-center gap-3 shadow-xl transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#09090B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#ECF59B]"
            >
              <span>Login to Portal</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ECF59B] text-black">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Structured 4-Column Obsidian Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#050507]/95 backdrop-blur-md text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 pt-14 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12">
            {/* Column 1 — Brand & Trust */}
            <div className="sm:col-span-2 lg:col-span-4 space-y-4">
              <div className="flex items-center gap-2.5">
                <BrandCubes size="sm" />
                <span className="font-display font-bold text-lg text-white tracking-tight">
                  Academic Risk Radar
                </span>
              </div>
              <p className="text-sm text-white/55 leading-relaxed max-w-xs">
                Explainable academic early-warning and mentoring platform built
                for universities to spot risk early and measure real impact.
              </p>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#ECF59B]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Server-enforced RBAC &middot; Explainable model</span>
              </div>
            </div>

            <nav aria-label="Footer navigation" className="contents">
              {/* Column 2 — PLATFORM */}
              <div className="lg:col-span-2 lg:col-start-6 space-y-3">
                <p className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  PLATFORM
                </p>
                <ul className="space-y-2.5 text-sm text-white/60">
                  <li>
                    <a
                      href="#features"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Features
                    </a>
                  </li>
                  <li>
                    <a
                      href="#how-it-works"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      How it works
                    </a>
                  </li>
                  <li>
                    <a
                      href="#features"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Risk model
                    </a>
                  </li>
                  <li>
                    <a
                      href="#how-it-works"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Impact analysis
                    </a>
                  </li>
                </ul>
              </div>

              {/* Column 3 — ROLE PORTALS */}
              <div className="lg:col-span-3 space-y-3">
                <p className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  ROLE PORTALS
                </p>
                <ul className="space-y-2.5 text-sm text-white/60">
                  <li>
                    <a
                      href="#roles"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Student portal
                    </a>
                  </li>
                  <li>
                    <a
                      href="#roles"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Mentor workspace
                    </a>
                  </li>
                  <li>
                    <a
                      href="#roles"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      HOD analytics
                    </a>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Admin console
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 4 — PRIVACY & ACCESS */}
              <div className="lg:col-span-2 space-y-3">
                <p className="text-xs font-display font-bold uppercase tracking-wider text-white">
                  PRIVACY &amp; ACCESS
                </p>
                <ul className="space-y-2.5 text-sm text-white/60">
                  <li>
                    <a
                      href="#privacy"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Privacy by design
                    </a>
                  </li>
                  <li>
                    <a
                      href="#privacy"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Audit transparency
                    </a>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Portal login
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/forgot-password"
                      className="block hover:text-[#ECF59B] focus-visible:text-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] rounded-sm transition-colors"
                    >
                      Reset password
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>

          {/* Bottom Divider & Copyright Bar */}
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/50">
            <div className="space-y-1">
              <p>
                &copy; 2026 Academic Risk Radar. All rights reserved.
              </p>
              <p className="text-white/40">
                Demo environment: data is imported by administrators.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-white/55">
              <Radar
                className="w-3.5 h-3.5 text-[#ECF59B] shrink-0"
                aria-hidden="true"
              />
              <span>Built for timely student support</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
