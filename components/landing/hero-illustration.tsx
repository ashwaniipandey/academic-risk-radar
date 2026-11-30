"use client";

import * as React from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ShieldCheck, TrendingDown, Users } from "lucide-react";

const METRIC_PILLS = [
  {
    label: "Low Risk",
    value: "64%",
    dot: "bg-emerald-500",
    offset: "-translate-y-1",
  },
  {
    label: "Medium",
    value: "24%",
    dot: "bg-amber-400",
    offset: "translate-y-0.5",
  },
  {
    label: "High Risk",
    value: "12%",
    dot: "bg-[#FF6B4A]",
    offset: "-translate-y-0.5",
  },
] as const;

export function HeroIllustration() {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 180, damping: 22 });
  const rotateY = useSpring(rawRotateY, { stiffness: 180, damping: 22 });

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawRotateY.set(px * 14); // +/- 7deg
    rawRotateX.set(-py * 14);
  }

  function handlePointerLeave() {
    rawRotateX.set(0);
    rawRotateY.set(0);
  }

  return (
    <figure
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="Dashboard preview illustration showing risk tiers and downward risk trend"
      className="relative w-full h-[220px] sm:h-[250px] overflow-hidden rounded-b-[28px] bg-[#E8F4FF] select-none"
    >
      {/* Vibrant layered organic background hills & arches */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 250"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M0 190 C 120 110, 240 215, 390 135 C 490 80, 560 120, 600 105 L 600 250 L 0 250 Z"
          fill="#60A5FA"
          fillOpacity="0.28"
        />
        <path
          d="M-20 220 C 110 140, 260 155, 380 205 C 470 240, 540 165, 620 185 L 620 260 L -20 260 Z"
          fill="#FF6B4A"
          fillOpacity="0.24"
        />
        <circle cx="520" cy="48" r="56" fill="#ECF59B" fillOpacity="0.7" />
        <circle cx="88" cy="215" r="70" fill="#ECF59B" fillOpacity="0.45" />
      </svg>

      {/* Top-right Illustration badge */}
      <span className="absolute top-3.5 right-4 z-20 rounded-full border border-black/10 bg-white/80 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-[#09090B]">
        Illustration
      </span>

      {/* Interactive 3D perspective stage */}
      <div className="perspective-1200 relative z-10 flex h-full w-full items-center justify-center px-4 sm:px-8 pb-6 pt-4">
        <motion.div
          style={prefersReducedMotion ? undefined : { rotateX, rotateY }}
          className="preserve-3d w-full max-w-[440px] rounded-2xl border border-white/80 bg-white/85 backdrop-blur-md p-3.5 sm:p-4 shadow-[0_18px_40px_rgba(15,23,42,0.12)]"
        >
          {/* Staggered floating metric pills */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {METRIC_PILLS.map((pill) => (
              <div
                key={pill.label}
                className={`rounded-xl border border-black/5 bg-white px-2.5 py-1.5 shadow-sm transition-transform ${pill.offset}`}
              >
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-black/65">
                  <span className={`h-2 w-2 rounded-full ${pill.dot}`} />
                  <span className="truncate">{pill.label}</span>
                </div>
                <div className="mt-0.5 font-mono text-sm sm:text-base font-bold text-[#09090B] tabular-nums">
                  {pill.value}
                </div>
              </div>
            ))}
          </div>

          {/* Animated SVG risk-reduction curve */}
          <div className="rounded-xl border border-black/5 bg-[#F8FBFF] px-3 py-2">
            <div className="mb-1 flex items-center justify-between text-[10px] font-medium text-black/55">
              <span>Risk Reduction Curve</span>
              <span className="font-mono text-emerald-700">-18.4 pts</span>
            </div>
            <svg
              viewBox="0 0 320 68"
              className="h-14 w-full overflow-visible"
              role="img"
              aria-label="Illustrative smooth downward risk curve"
            >
              <line
                x1="0"
                y1="20"
                x2="320"
                y2="20"
                stroke="#09090B"
                strokeOpacity="0.07"
                strokeDasharray="3 3"
              />
              <line
                x1="0"
                y1="46"
                x2="320"
                y2="46"
                stroke="#09090B"
                strokeOpacity="0.07"
                strokeDasharray="3 3"
              />
              <motion.path
                d="M12 16 C 65 14, 95 28, 150 32 C 205 36, 245 50, 306 56"
                fill="none"
                stroke="#09090B"
                strokeWidth="2.5"
                strokeLinecap="round"
                initial={
                  prefersReducedMotion ? { pathLength: 1 } : { pathLength: 0 }
                }
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
              {[
                { cx: 12, cy: 16, fill: "#FF6B4A" },
                { cx: 150, cy: 32, fill: "#FBBF24" },
                { cx: 306, cy: 56, fill: "#22C55E" },
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.cx} cy={pt.cy} r="6" fill={pt.fill} fillOpacity="0.22" />
                  <circle cx={pt.cx} cy={pt.cy} r="3.5" fill={pt.fill} stroke="#FFFFFF" strokeWidth="1.5" />
                </g>
              ))}
            </svg>
          </div>
        </motion.div>
      </div>

      {/* Bottom-left overlapping circular white icon chips */}
      <div
        aria-hidden="true"
        className="absolute bottom-3.5 left-4 z-20 flex items-center -space-x-2"
      >
        {[ShieldCheck, TrendingDown, Users].map((Icon, i) => (
          <span
            key={i}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-black/5 bg-white text-black shadow-sm"
          >
            <Icon className="h-4 w-4" />
          </span>
        ))}
      </div>
    </figure>
  );
}
