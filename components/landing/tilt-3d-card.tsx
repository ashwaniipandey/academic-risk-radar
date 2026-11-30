"use client";

import * as React from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

function hexWithAlpha(hex: string, alpha: number): string {
  const normalized = hex.trim().replace(/^#/, "");
  if (normalized.length !== 6) {
    return `rgba(236, 245, 155, ${alpha})`;
  }
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(236, 245, 155, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
  active?: boolean;
  style?: React.CSSProperties;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onFocus?: () => void;
  onClick?: () => void;
}

export function Tilt3DCard({
  children,
  className = "",
  glowColor = "#ECF59B",
  active = false,
  style,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onClick,
}: Tilt3DCardProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [hovered, setHovered] = React.useState(false);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const springConfig = { stiffness: 260, damping: 22, mass: 0.6 };
  const rotateX = useSpring(rotateXRaw, springConfig);
  const rotateY = useSpring(rotateYRaw, springConfig);

  const spotColor = hexWithAlpha(glowColor, 0.16);
  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${spotX}% ${spotY}%, ${spotColor}, transparent 72%)`;

  function canTiltDesktop(): boolean {
    if (prefersReducedMotion) return false;
    if (typeof window === "undefined") return false;
    if (window.matchMedia) {
      return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    }
    return window.innerWidth >= 768;
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!canTiltDesktop()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    spotX.set(px * 100);
    spotY.set(py * 100);
    rotateYRaw.set((px - 0.5) * 12);
    rotateXRaw.set((0.5 - py) * 12);
  }

  function handleEnter() {
    setHovered(true);
    onMouseEnter?.();
  }

  function handleLeave() {
    setHovered(false);
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    onMouseLeave?.();
  }

  const borderGlow = hexWithAlpha(glowColor, active ? 0.72 : 0.45);
  const outerGlow = hexWithAlpha(glowColor, active ? 0.28 : 0.18);

  return (
    <div className="perspective-1200 h-full">
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={onFocus}
        onClick={onClick}
        animate={
          prefersReducedMotion ? undefined : { y: active ? -6 : 0 }
        }
        whileHover={prefersReducedMotion ? undefined : { y: -6 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        style={{
          ...style,
          rotateX: prefersReducedMotion ? 0 : rotateX,
          rotateY: prefersReducedMotion ? 0 : rotateY,
          transformStyle: prefersReducedMotion ? undefined : "preserve-3d",
        }}
        className={`relative h-full overflow-hidden transition-[border-color,opacity,box-shadow] duration-300 ${className}`}
      >
        {/* Soft pointer-tracked radial spotlight overlay */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            background: spotlightBg,
            opacity: hovered ? 1 : active ? 0.45 : 0,
          }}
        />

        {/* Dynamic pastel border highlight + depth shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: hovered || active ? 1 : 0,
            boxShadow: `inset 0 0 0 1px ${borderGlow}, 0 18px 36px -14px ${outerGlow}`,
          }}
        />

        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}
