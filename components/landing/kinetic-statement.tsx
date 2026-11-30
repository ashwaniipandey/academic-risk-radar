"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const LINE_1 = "Early Warning";
const LINE_2 = "Platform";

const HIGHLIGHT_ROTATIONS: Record<string, number> = {
  "0-8": -18, // 'i' in Warning
  "1-5": 16,  // 'o' in Platform
  "0-2": -12, // 'r' in Early
};

function KineticLine({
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
  return (
    <span aria-hidden="true" className="block">
      {text.split("").map((char, idx) => {
        const key = `${lineIndex}-${idx}`;
        const initialRotate = HIGHLIGHT_ROTATIONS[key] ?? 0;
        const displayChar = char === " " ? "\u00A0" : char;

        if (reduced) {
          return (
            <span key={key} className="inline-block">
              {displayChar}
            </span>
          );
        }

        return (
          <motion.span
            key={key}
            initial={{ y: 44, opacity: 0, scale: 0.8, rotate: initialRotate }}
            whileInView={{ y: 0, opacity: 1, scale: 1, rotate: 0 }}
            whileHover={
              char === " "
                ? undefined
                : { y: -8, rotate: idx % 2 === 0 ? -6 : 6 }
            }
            viewport={{ once: true, amount: 0.35 }}
            transition={{
              type: "spring",
              stiffness: 240,
              damping: 16,
              delay: baseDelay + idx * 0.03,
            }}
            className="inline-block"
          >
            {displayChar}
          </motion.span>
        );
      })}
    </span>
  );
}

export function KineticStatement() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <section
      aria-labelledby="kinetic-statement-heading"
      className="relative overflow-hidden bg-[#000000] py-24 sm:py-36 px-4 sm:px-8 border-t border-white/5"
    >
      <div className="mx-auto max-w-[1380px] min-h-[72vh] flex flex-col justify-between gap-16">
        {/* Center Kinetic Headline + 3D Shapes */}
        <div className="relative my-auto py-8">
          {/* 1. Coral Double-Capsule above left side of Line 1 */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -8, 0], rotate: [-6, -2, -6] }
            }
            transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-6 left-2 sm:left-8 w-14 h-14 sm:w-20 sm:h-20"
          >
            <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-[0_12px_24px_rgba(255,107,74,0.35)]" fill="none">
              <defs>
                <linearGradient id="coral-cap-1" x1="10" y1="10" x2="70" y2="70" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FF9E7D" />
                  <stop offset="100%" stopColor="#FF6B4A" />
                </linearGradient>
              </defs>
              <rect x="14" y="28" width="50" height="26" rx="13" transform="rotate(-18 39 41)" fill="#C2410C" fillOpacity="0.45" />
              <rect x="12" y="16" width="52" height="28" rx="14" transform="rotate(-18 38 30)" fill="url(#coral-cap-1)" />
              <rect x="20" y="21" width="28" height="8" rx="4" transform="rotate(-18 34 25)" fill="#FFFFFF" fillOpacity="0.65" />
            </svg>
          </motion.div>

          {/* 2. Blush-Pink Rounded 3D Cube to the right of Line 1 */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, 7, 0], rotate: [14, 20, 14] }
            }
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute top-2 right-2 sm:right-12 lg:right-24 w-12 h-12 sm:w-16 sm:h-16"
          >
            <svg viewBox="0 0 72 72" className="w-full h-full drop-shadow-[0_12px_24px_rgba(255,133,192,0.35)]" fill="none">
              <defs>
                <linearGradient id="pink-cube-grad" x1="8" y1="8" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFD6EE" />
                  <stop offset="100%" stopColor="#FF85C0" />
                </linearGradient>
              </defs>
              <rect x="16" y="18" width="44" height="44" rx="12" fill="#BE185D" fillOpacity="0.4" />
              <rect x="10" y="10" width="46" height="46" rx="12" fill="url(#pink-cube-grad)" />
              <rect x="16" y="15" width="26" height="10" rx="5" fill="#FFFFFF" fillOpacity="0.65" />
            </svg>
          </motion.div>

          {/* 3. Butter-Lime 3D Squiggle tucked beneath middle of Line 2 */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -6, 0], rotate: [-4, 4, -4] }
            }
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -bottom-8 left-[32%] sm:left-[44%] w-16 h-16 sm:w-20 sm:h-20"
          >
            <svg viewBox="0 0 80 80" className="w-full h-full drop-shadow-[0_12px_24px_rgba(236,245,155,0.28)]" fill="none">
              <defs>
                <linearGradient id="lime-squiggle-grad" x1="10" y1="14" x2="70" y2="64" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ECF59B" />
                  <stop offset="100%" stopColor="#FACC15" />
                </linearGradient>
              </defs>
              <path
                d="M14 54 C 20 30, 34 30, 41 44 C 48 58, 60 58, 66 32"
                stroke="#A16207"
                strokeOpacity="0.45"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M14 49 C 20 25, 34 25, 41 39 C 48 53, 60 53, 66 27"
                stroke="url(#lime-squiggle-grad)"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M18 44 C 23 28, 33 28, 39 38"
                stroke="#FFFFFF"
                strokeOpacity="0.7"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>

          <h2
            id="kinetic-statement-heading"
            className="relative z-10 font-display font-extrabold text-white tracking-[-0.04em] leading-[0.98] text-[48px] sm:text-[84px] md:text-[108px] lg:text-[132px] select-none"
          >
            <span className="sr-only">Early Warning Platform</span>
            <KineticLine
              text={LINE_1}
              lineIndex={0}
              baseDelay={0}
              reduced={prefersReducedMotion}
            />
            <span className="block sm:pl-[24%] md:pl-[34%] lg:pl-[40%] mt-2 sm:mt-4">
              <KineticLine
                text={LINE_2}
                lineIndex={1}
                baseDelay={0.22}
                reduced={prefersReducedMotion}
              />
            </span>
          </h2>
        </div>

        {/* Bottom Editorial Bar */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-4">
          <p className="text-sm sm:text-base text-white/55 max-w-md leading-relaxed">
            &lt;&lt; At Academic Risk Radar,{" "}
            <span className="text-white font-semibold">
              we believe in spotting struggle early
            </span>{" "}
            so every mentor can act before failure happens. &gt;&gt;
          </p>

          <motion.div
            whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.03 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 22 }}
            className="self-start sm:self-auto"
          >
            <Link
              href="/login"
              className="bg-[#ECF59B] hover:bg-white text-black font-semibold text-sm px-7 py-3 rounded-full transition-colors shadow-[0_0_30px_rgba(236,245,155,0.22)] inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <span>Get Started</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
