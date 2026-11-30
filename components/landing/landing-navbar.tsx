"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandCubes } from "@/components/landing/brand-cubes";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#roles", label: "For each role" },
  { href: "#privacy", label: "Privacy" },
] as const;

const ROLE_AVATARS = [
  { letter: "S", bg: "bg-[#ECF59B]" },
  { letter: "M", bg: "bg-[#FFD6EE]" },
  { letter: "H", bg: "bg-[#C8B6FF]" },
  { letter: "A", bg: "bg-[#FF8C73]" },
] as const;

export interface LandingNavbarProps {
  ctaHref?: string;
  ctaLabel?: string;
}

export function LandingNavbar({
  ctaHref = "/login",
  ctaLabel = "Login",
}: LandingNavbarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();

  const hoverAnim = prefersReducedMotion ? undefined : { y: -2, scale: 1.03 };
  const tapAnim = prefersReducedMotion ? undefined : { scale: 0.97 };

  return (
    <header className="sticky top-0 z-40 bg-black/75 backdrop-blur-md border-b border-white/5">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-[#ECF59B] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to content
      </a>

      <div className="mx-auto flex h-20 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-8">
        {/* Left: Brand mark */}
        <Link
          href="/"
          className="flex items-center gap-3 font-display font-bold text-white text-sm sm:text-base tracking-tight rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
        >
          <BrandCubes size="sm" />
          <span>Academic Risk Radar</span>
        </Link>

        {/* Center: Floating pure-white pill links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-2.5"
        >
          {NAV_LINKS.map((item) => (
            <motion.a
              key={item.href}
              href={item.href}
              whileHover={hoverAnim}
              whileTap={tapAnim}
              transition={{ type: "spring", stiffness: 400, damping: 24 }}
              className="bg-white text-black font-medium text-sm px-5 py-2 rounded-full transition-colors hover:bg-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              {item.label}
            </motion.a>
          ))}
        </nav>

        {/* Right: Trust pill + Butter-Lime Auth CTA + Mobile menu toggle */}
        <div className="flex items-center gap-3">
          <div className="hidden xl:inline-flex items-center gap-2.5 bg-white text-black rounded-full pl-2 pr-4 py-1.5 text-xs font-semibold">
            <span className="flex items-center -space-x-1.5" aria-hidden="true">
              {ROLE_AVATARS.map((role) => (
                <span
                  key={role.letter}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-black ${role.bg}`}
                >
                  {role.letter}
                </span>
              ))}
            </span>
            <span>4 Roles · Explainable</span>
          </div>

          <Link
            href={ctaHref}
            className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#ECF59B] text-black hover:bg-white font-semibold text-sm pl-5 pr-2 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <span>{ctaLabel}</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-[#ECF59B]">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <button
            type="button"
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full bg-white text-black hover:bg-[#ECF59B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="landing-mobile-menu"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden border-t border-white/10 bg-[#000000] px-4 py-4 lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-2.5">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-white px-5 py-2.5 text-center text-sm font-medium text-black transition-colors hover:bg-[#ECF59B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
                >
                  {item.label}
                </a>
              ))}
              <Link
                href={ctaHref}
                onClick={() => setMobileOpen(false)}
                className="mt-1 inline-flex w-full items-center justify-between rounded-full bg-[#ECF59B] pl-5 pr-2 py-2 text-sm font-semibold text-black transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
              >
                <span>{ctaLabel}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-[#ECF59B]">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
