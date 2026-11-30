"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandCubes } from "@/components/landing/brand-cubes";

const STORAGE_KEY = "arr-intro-played";

type Stage = "pair" | "morph" | "split" | "snap" | "exit";

export function CubePreloader() {
  const [shouldShow, setShouldShow] = React.useState(false);
  const [stage, setStage] = React.useState<Stage>("pair");

  const dismiss = React.useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    setShouldShow(false);
  }, []);

  React.useEffect(() => {
    let played = false;
    try {
      played = Boolean(sessionStorage.getItem(STORAGE_KEY));
    } catch {
      played = false;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (played || reducedMotion) {
      return;
    }

    setShouldShow(true);
    setStage("pair");

    const timers = [
      window.setTimeout(() => setStage("morph"), 450),
      window.setTimeout(() => setStage("split"), 950),
      window.setTimeout(() => setStage("snap"), 1650),
      window.setTimeout(() => setStage("exit"), 2150),
      window.setTimeout(() => dismiss(), 2450),
    ];

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        dismiss();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dismiss]);

  const showTitle = stage === "split" || stage === "snap" || stage === "exit";
  const isSplit = stage === "split";
  const showAllFour = stage !== "pair";

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Academic Risk Radar introduction"
          initial={{ opacity: 1, y: 0 }}
          animate={
            stage === "exit" ? { opacity: 0, y: -32 } : { opacity: 1, y: 0 }
          }
          exit={{ opacity: 0, y: -32 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-[#000000] text-white flex flex-col items-center justify-between py-8 px-6"
        >
          {/* Top bar */}
          <div className="flex items-center gap-2.5">
            <BrandCubes size="sm" />
            <span className="text-xs font-medium tracking-wide text-white">
              Academic Risk Radar
            </span>
          </div>

          {/* Center stage */}
          <div className="flex flex-col items-center justify-center gap-6 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 14, scale: 0.92 }}
              animate={
                showTitle
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 14, scale: 0.92 }
              }
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#ECF59B]"
            >
              RiskRadar
            </motion.h2>

            {stage === "pair" ? (
              <motion.div
                layout
                className="flex items-center justify-center gap-3 h-20"
              >
                <motion.span
                  initial={{ opacity: 0, x: -16, scale: 0.8 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="block w-8 h-8 rounded-[8px] bg-[#ECF59B]"
                />
                <motion.span
                  initial={{ opacity: 0, x: 16, scale: 0.8 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="block w-8 h-8 rounded-[8px] bg-white"
                />
              </motion.div>
            ) : (
              <motion.div
                initial={{ rotate: -25, scale: 0.85 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="flex items-center justify-center min-h-20"
              >
                {/* Left pair */}
                <motion.div
                  animate={{ x: isSplit ? -16 : 0 }}
                  transition={{ type: "spring", stiffness: 240, damping: 22 }}
                  className="flex flex-col gap-2"
                >
                  <motion.span
                    animate={{
                      rotate: showAllFour ? -15 : 0,
                      x: showAllFour ? -3 : 0,
                      y: showAllFour ? -3 : 0,
                    }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    className="block w-8 h-8 rounded-[8px] bg-[#ECF59B]"
                  />
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="block w-8 h-8 rounded-[8px] bg-white"
                  />
                </motion.div>

                {/* Center reveal text */}
                <AnimatePresence>
                  {isSplit && (
                    <motion.span
                      key="reveal-text"
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: "auto" }}
                      exit={{ opacity: 0, width: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="overflow-hidden whitespace-nowrap font-display text-sm sm:text-base font-semibold text-white px-2"
                    >
                      Where Support Arrives Early
                    </motion.span>
                  )}
                </AnimatePresence>

                {/* Right pair */}
                <motion.div
                  animate={{ x: isSplit ? 16 : 0 }}
                  transition={{ type: "spring", stiffness: 240, damping: 22 }}
                  className="flex flex-col gap-2 ml-2"
                >
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="block w-8 h-8 rounded-[8px] bg-white"
                  />
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 20 }}
                    className="block w-8 h-8 rounded-[8px] bg-white"
                  />
                </motion.div>
              </motion.div>
            )}
          </div>

          {/* Bottom bar */}
          <div className="w-full max-w-5xl flex items-center justify-between gap-4">
            <span className="hidden sm:inline-block w-10" aria-hidden="true" />
            <p className="text-xs text-white/60 text-center flex-1">
              &lt;&lt; <span className="text-white font-semibold">Early</span>{" "}
              Warning With{" "}
              <span className="text-white font-semibold">Measurable</span>{" "}
              Impact &gt;&gt;
            </p>
            <button
              type="button"
              onClick={dismiss}
              className="text-xs text-white/60 hover:text-white transition-colors px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              Skip
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
