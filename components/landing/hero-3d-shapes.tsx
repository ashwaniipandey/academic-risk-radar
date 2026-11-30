"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface Shape3DProps {
  size?: "sm" | "md";
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md", string> = {
  sm: "mx-1.5 -mt-0.5 w-6 h-6 sm:w-7 sm:h-7",
  md: "mx-1.5 -mt-1 w-9 h-9 sm:w-11 sm:h-11",
};

export function RadarDisc3D({ size = "md", className = "" }: Shape3DProps) {
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const rimId = `radar-rim-${uid}`;
  const sweepId = `radar-sweep-${uid}`;

  return (
    <motion.span
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { y: [0, -3, 0], rotate: [-3, 3, -3] }
      }
      transition={{
        duration: 4.8,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`inline-flex items-center justify-center align-middle select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full drop-shadow-[0_4px_14px_rgba(236,245,155,0.38)]"
        fill="none"
      >
        <defs>
          <linearGradient id={rimId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ECF59B" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#C8B6FF" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id={sweepId} x1="32" y1="32" x2="54" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ECF59B" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ECF59B" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        {/* 3D dark bevel base */}
        <circle cx="32" cy="34" r="24" fill="#07070A" />
        {/* Frosted obsidian disc */}
        <circle cx="32" cy="31" r="24" fill="#13131A" stroke={`url(#${rimId})`} strokeWidth="2.4" />
        {/* Concentric radar rings */}
        <circle cx="32" cy="31" r="16.5" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.2" />
        <circle cx="32" cy="31" r="9.5" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="1.2" />
        {/* Crosshair axes */}
        <path d="M32 10V52M11 31H53" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1" />
        {/* Butter-Lime sweep beam */}
        <path d="M32 31 L48 16 A22 22 0 0 1 53 31 Z" fill={`url(#${sweepId})`} />
        <line x1="32" y1="31" x2="48" y2="16" stroke="#ECF59B" strokeWidth="2" strokeLinecap="round" />
        {/* Glowing center blip */}
        <circle cx="32" cy="31" r="3.8" fill="#ECF59B" />
        <circle cx="32" cy="31" r="6.5" stroke="#ECF59B" strokeOpacity="0.5" strokeWidth="1.3" />
      </svg>
    </motion.span>
  );
}

export function SignalBars3D({ size = "md", className = "" }: Shape3DProps) {
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const tileId = `signal-tile-${uid}`;
  const bevelId = `signal-bevel-${uid}`;

  return (
    <motion.span
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { y: [0, 3, 0], rotate: [2, -3, 2] }
      }
      transition={{
        duration: 5.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={`inline-flex items-center justify-center align-middle select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full drop-shadow-[0_4px_14px_rgba(255,140,115,0.36)]"
        fill="none"
      >
        <defs>
          <linearGradient id={tileId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E1E28" />
            <stop offset="100%" stopColor="#0C0C11" />
          </linearGradient>
          <linearGradient id={bevelId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="50%" stopColor="#FFD6EE" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ECF59B" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* Depth shadow tile */}
        <rect
          x="10"
          y="14"
          width="44"
          height="42"
          rx="12"
          transform="rotate(-7 32 35)"
          fill="#060608"
        />
        {/* Tilted dark glass bevel tile */}
        <rect
          x="10"
          y="10"
          width="44"
          height="42"
          rx="12"
          transform="rotate(-7 32 31)"
          fill={`url(#${tileId})`}
          stroke={`url(#${bevelId})`}
          strokeWidth="2.2"
        />
        {/* Rising-and-falling telemetry bars inside tilted tile */}
        <g transform="rotate(-7 32 31)">
          <rect x="19" y="29" width="6.5" height="14" rx="3" fill="#FF8C73" />
          <rect x="28.75" y="23" width="6.5" height="20" rx="3" fill="#FBBF24" />
          <rect x="38.5" y="18" width="6.5" height="25" rx="3" fill="#ECF59B" />
          {/* Specular top edge sheen */}
          <path d="M18 15H44" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
    </motion.span>
  );
}
