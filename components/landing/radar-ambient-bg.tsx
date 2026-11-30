"use client";

import { motion, useReducedMotion } from "framer-motion";

const COMPACT_BLIPS = [
  { top: "14%", left: "3.5%", color: "#ECF59B", size: "h-2 w-2", delay: 0 },
  { top: "38%", left: "2%", color: "#4ADE80", size: "h-2 w-2", delay: 1.1 },
  { top: "68%", left: "4.5%", color: "#FBBF24", size: "h-2 w-2", delay: 2.2 },
  { top: "86%", left: "2.5%", color: "#FF6B6B", size: "h-2 w-2", delay: 0.7 },
  { top: "18%", right: "3%", color: "#FF6B6B", size: "h-2 w-2", delay: 0.5 },
  { top: "46%", right: "4%", color: "#ECF59B", size: "h-2 w-2", delay: 1.6 },
  { top: "74%", right: "2.5%", color: "#4ADE80", size: "h-2 w-2", delay: 2.4 },
  { top: "88%", right: "5%", color: "#FBBF24", size: "h-2 w-2", delay: 1.3 },
] as const;

const FULL_PAGE_BLIPS = [
  { top: "5%", left: "3%", color: "#ECF59B", size: "h-2 w-2", delay: 0 },
  { top: "12%", right: "3.5%", color: "#FF6B6B", size: "h-2 w-2", delay: 0.7 },
  { top: "24%", left: "2.5%", color: "#4ADE80", size: "h-2 w-2", delay: 1.4 },
  { top: "34%", right: "2.5%", color: "#FBBF24", size: "h-2 w-2", delay: 2.1 },
  { top: "48%", left: "4%", color: "#C8B6FF", size: "h-2 w-2", delay: 0.4 },
  { top: "58%", right: "4%", color: "#ECF59B", size: "h-2 w-2", delay: 1.7 },
  { top: "71%", left: "2.5%", color: "#FBBF24", size: "h-2 w-2", delay: 1.1 },
  { top: "80%", right: "3%", color: "#4ADE80", size: "h-2 w-2", delay: 2.3 },
  { top: "91%", left: "3.5%", color: "#FF6B6B", size: "h-2 w-2", delay: 0.9 },
] as const;

const COMPACT_LABELS = [
  { top: "16%", side: "left-6", text: "SEC-01", dot: "#ECF59B" },
  { top: "62%", side: "left-6", text: "ATTN < 75%", dot: "#FBBF24" },
  { top: "24%", side: "right-6", text: "TREND Δ", dot: "#C8B6FF" },
  { top: "78%", side: "right-6", text: "RISK INDEX", dot: "#FF6B6B" },
] as const;

const FULL_PAGE_LABELS = [
  { top: "6%", side: "left-6", text: "SEC-01", dot: "#ECF59B" },
  { top: "16%", side: "right-6", text: "ATTN < 75%", dot: "#FBBF24" },
  { top: "31%", side: "left-6", text: "TREND Δ", dot: "#C8B6FF" },
  { top: "46%", side: "right-6", text: "WEIGHT 35/30/20/15", dot: "#ECF59B" },
  { top: "63%", side: "left-6", text: "COHORT MATCH", dot: "#4ADE80" },
  { top: "79%", side: "right-6", text: "RISK INDEX", dot: "#FF6B6B" },
  { top: "92%", side: "left-6", text: "AUDIT LOG", dot: "#FFD6EE" },
] as const;

const FULL_PAGE_RADARS = [
  { top: "6%", side: "left" as const, size: "h-[460px] w-[460px] sm:h-[640px] sm:w-[640px]", delay: 0 },
  { top: "27%", side: "right" as const, size: "h-[420px] w-[420px] sm:h-[600px] sm:w-[600px]", delay: 3 },
  { top: "52%", side: "left" as const, size: "h-[440px] w-[440px] sm:h-[620px] sm:w-[620px]", delay: 6 },
  { top: "76%", side: "right" as const, size: "h-[400px] w-[400px] sm:h-[560px] sm:w-[560px]", delay: 2 },
] as const;

function RadarFlankRings({
  prefersReducedMotion,
  delay = 0,
  fromDeg = 0,
}: {
  prefersReducedMotion: boolean;
  delay?: number;
  fromDeg?: number;
}) {
  return (
    <>
      <div className="absolute inset-0 rounded-full border border-[#ECF59B]/[0.22]" />
      <div className="absolute inset-[18%] rounded-full border border-white/[0.15]" />
      <div className="absolute inset-[38%] rounded-full border border-white/[0.20]" />
      <div className="absolute inset-[58%] rounded-full border border-white/[0.14]" />
      <motion.div
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "linear",
          delay,
        }}
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(from ${fromDeg}deg, rgba(236,245,155,0.48) 0deg, rgba(236,245,155,0.24) 4deg, rgba(236,245,155,0.08) 38deg, transparent 74deg, transparent 360deg)`,
        }}
      />
    </>
  );
}

export function RadarAmbientBg({ fullPage = false }: { fullPage?: boolean }) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const blips = fullPage ? FULL_PAGE_BLIPS : COMPACT_BLIPS;
  const labels = fullPage ? FULL_PAGE_LABELS : COMPACT_LABELS;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Crisp architectural coordinate dot & line grid with subtle pastel intersection highlights */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 0 0, rgba(236,245,155,0.14) 1.3px, transparent 1.3px), linear-gradient(to right, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.09) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
          backgroundSize: "64px 64px, 64px 64px, 64px 64px, 16px 16px",
          maskImage: fullPage
            ? "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 2.5%, rgba(0,0,0,0.95) 97.5%, transparent 100%)"
            : "radial-gradient(ellipse 95% 85% at 50% 50%, rgba(0,0,0,0.95) 35%, transparent 100%)",
          WebkitMaskImage: fullPage
            ? "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.95) 2.5%, rgba(0,0,0,0.95) 97.5%, transparent 100%)"
            : "radial-gradient(ellipse 95% 85% at 50% 50%, rgba(0,0,0,0.95) 35%, transparent 100%)",
        }}
      />

      {/* Soft ambient 3D depth glow washes on outer left/right flanks */}
      <div
        className="absolute -left-44 top-[8%] h-[520px] w-[520px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(236,245,155,0.08) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute -right-44 top-[42%] h-[560px] w-[560px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(200,182,255,0.08) 0%, transparent 70%)",
        }}
      />
      <div
        className="absolute -left-36 top-[74%] h-[480px] w-[480px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,214,238,0.06) 0%, transparent 70%)",
        }}
      />

      {fullPage ? (
        FULL_PAGE_RADARS.map((radar, idx) => (
          <div
            key={idx}
            style={{ top: radar.top }}
            className={`absolute ${
              radar.side === "left"
                ? "-left-56 sm:-left-64"
                : "-right-56 sm:-right-64"
            } ${radar.size} rounded-full`}
          >
            <RadarFlankRings
              prefersReducedMotion={prefersReducedMotion}
              delay={radar.delay}
              fromDeg={radar.side === "right" ? 180 : 0}
            />
          </div>
        ))
      ) : (
        <>
          <div className="absolute -left-56 sm:-left-64 top-1/2 -translate-y-1/2 h-[440px] w-[440px] sm:h-[620px] sm:w-[620px] rounded-full">
            <RadarFlankRings prefersReducedMotion={prefersReducedMotion} />
          </div>
          <div className="absolute -right-56 sm:-right-64 top-[38%] -translate-y-1/2 h-[420px] w-[420px] sm:h-[580px] sm:w-[580px] rounded-full">
            <RadarFlankRings
              prefersReducedMotion={prefersReducedMotion}
              delay={4}
              fromDeg={180}
            />
          </div>
        </>
      )}

      {/* Bright pulsing telemetry blip dots along outer flanks */}
      {blips.map((blip, idx) => (
        <motion.span
          key={idx}
          animate={
            prefersReducedMotion
              ? { opacity: 0.7 }
              : { opacity: [0.35, 1, 0.35], scale: [0.95, 1.45, 0.95] }
          }
          transition={{
            duration: 3.4,
            repeat: Infinity,
            ease: "easeInOut",
            delay: blip.delay,
          }}
          style={{
            top: blip.top,
            left: "left" in blip ? blip.left : undefined,
            right: "right" in blip ? blip.right : undefined,
            backgroundColor: blip.color,
            boxShadow: `0 0 14px ${blip.color}, 0 0 28px ${blip.color}88`,
          }}
          className={`absolute rounded-full ${blip.size}`}
        />
      ))}

      {/* Wide-screen flank telemetry labels with glowing indicator dots */}
      {labels.map((item) => (
        <span
          key={item.text}
          style={{ top: item.top }}
          className={`hidden 2xl:inline-flex items-center gap-2 absolute ${item.side} font-mono text-[10px] tracking-[0.18em] text-white/40`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full shrink-0"
            style={{
              backgroundColor: item.dot,
              boxShadow: `0 0 8px ${item.dot}`,
            }}
          />
          {item.text}
        </span>
      ))}
    </div>
  );
}
