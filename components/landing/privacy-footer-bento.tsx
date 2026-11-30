"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Database,
  Eye,
  FileCheck2,
  Lock,
} from "lucide-react";
import { BrandCubes } from "@/components/landing/brand-cubes";

const PRIVACY_CARDS = [
  {
    icon: Lock,
    bg: "bg-[#C8B6FF]",
    title: "Server-enforced RBAC",
    description:
      "Every route and server action verifies role and scope (user.department, assigned mentor, or own session).",
  },
  {
    icon: Eye,
    bg: "bg-[#ECF59B]",
    title: "Full audit transparency",
    description:
      "Every view, export, and change is written to an immutable AuditLog; students can see who viewed their data.",
  },
  {
    icon: FileCheck2,
    bg: "bg-[#FFD6EE]",
    title: "Private vs shared notes",
    description:
      "Mentor private notes are never returned to student queries and never included in emails.",
  },
  {
    icon: Database,
    bg: "bg-[#FDE68A]",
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
        className="scroll-mt-24 py-20 sm:py-24 px-4 sm:px-8 border-t border-white/10 bg-[#000000] text-white"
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
                  whileHover={prefersReducedMotion ? undefined : { y: -4 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 22,
                    delay: prefersReducedMotion ? 0 : idx * 0.06,
                  }}
                  className="bg-[#111116] border border-white/10 rounded-[26px] p-6 flex flex-col gap-4 hover:border-[#ECF59B]/40 transition-colors"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${card.bg} text-black shadow-sm`}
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
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Call-to-Action Band */}
      <section
        aria-labelledby="cta-heading"
        className="py-16 sm:py-20 px-4 sm:px-8 bg-[#000000]"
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

      {/* Minimal Obsidian Footer */}
      <footer className="border-t border-white/10 bg-[#000000] py-10 px-4 sm:px-8 text-white">
        <div className="mx-auto max-w-[1380px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <BrandCubes size="sm" />
              <span className="font-display font-bold text-sm text-white">
                Academic Risk Radar
              </span>
              <span className="text-xs text-white/50">
                &middot; Built with ReactJs (Next.js)
              </span>
            </div>
            <p className="text-xs text-white/55">
              Demo environment: data is imported by administrators.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs text-white/70"
          >
            <a
              href="#features"
              className="hover:text-[#ECF59B] transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#ECF59B] transition-colors"
            >
              How it works
            </a>
            <a
              href="#roles"
              className="hover:text-[#ECF59B] transition-colors"
            >
              For each role
            </a>
            <a
              href="#privacy"
              className="hover:text-[#ECF59B] transition-colors"
            >
              Privacy
            </a>
            <Link
              href="/login"
              className="text-[#ECF59B] font-semibold hover:text-white transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
