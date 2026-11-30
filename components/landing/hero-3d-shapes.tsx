"use client";

import { motion, useReducedMotion } from "framer-motion";

export function PinkCapsule3D() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.span
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { y: [0, -4, 0], rotate: [-4, 2, -4] }
      }
      transition={{
        duration: 4.5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="inline-flex items-center justify-center align-middle mx-1.5 -mt-1 w-10 h-10 sm:w-12 sm:h-12 select-none"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full drop-shadow-[0_8px_16px_rgba(244,114,182,0.35)]"
        fill="none"
      >
        <defs>
          <linearGradient id="pink-cap-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFD6EE" />
            <stop offset="55%" stopColor="#F9A8D4" />
            <stop offset="100%" stopColor="#F472B6" />
          </linearGradient>
          <linearGradient id="pink-cap-top" x1="12" y1="10" x2="44" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFD6EE" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        {/* Bottom stacked disc */}
        <rect
          x="10"
          y="26"
          width="44"
          height="26"
          rx="13"
          transform="rotate(-12 32 39)"
          fill="#DB2777"
          fillOpacity="0.45"
        />
        {/* Primary glossy capsule */}
        <rect
          x="8"
          y="14"
          width="48"
          height="32"
          rx="16"
          transform="rotate(-12 32 30)"
          fill="url(#pink-cap-grad)"
        />
        {/* Specular highlight */}
        <rect
          x="14"
          y="18"
          width="32"
          height="10"
          rx="5"
          transform="rotate(-12 30 23)"
          fill="url(#pink-cap-top)"
        />
      </svg>
    </motion.span>
  );
}

export function LimeSquiggle3D() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.span
      aria-hidden="true"
      animate={
        prefersReducedMotion
          ? undefined
          : { y: [0, 4, 0], rotate: [3, -3, 3] }
      }
      transition={{
        duration: 5,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="inline-flex items-center justify-center align-middle mx-1.5 -mt-1 w-10 h-10 sm:w-12 sm:h-12 select-none"
    >
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full drop-shadow-[0_8px_16px_rgba(236,245,155,0.3)]"
        fill="none"
      >
        <defs>
          <linearGradient id="lime-wave-grad" x1="6" y1="12" x2="58" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ECF59B" />
            <stop offset="55%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>
        {/* Depth shadow ribbon */}
        <path
          d="M12 43C16 25 26 25 32 37C38 49 48 49 52 27"
          stroke="#CA8A04"
          strokeOpacity="0.45"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Main glossy ribbon */}
        <path
          d="M12 39C16 21 26 21 32 33C38 45 48 45 52 23"
          stroke="url(#lime-wave-grad)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Specular sheen */}
        <path
          d="M14 36C18 22 25 22 31 32"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    </motion.span>
  );
}
