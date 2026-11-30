"use client";

import { cn } from "@/lib/utils";

export interface BrandCubesProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CONFIG = {
  sm: {
    container: "w-7 h-7 gap-0.5",
    cube: "w-3 h-3 rounded-[4px]",
    tiltedOffset: "-translate-x-0.5 -translate-y-0.5",
  },
  md: {
    container: "w-11 h-11 gap-1",
    cube: "w-5 h-5 rounded-[6px]",
    tiltedOffset: "-translate-x-1 -translate-y-1",
  },
  lg: {
    container: "w-16 h-16 gap-1.5",
    cube: "w-7 h-7 rounded-[8px]",
    tiltedOffset: "-translate-x-1.5 -translate-y-1.5",
  },
} as const;

export function BrandCubes({ size = "sm", className }: BrandCubesProps) {
  const cfg = SIZE_CONFIG[size];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid grid-cols-2 place-items-center shrink-0",
        cfg.container,
        className
      )}
    >
      {/* Top-left: tilted Butter-Lime cube */}
      <span
        className={cn(
          "block bg-[#ECF59B] -rotate-[15deg] shadow-sm",
          cfg.cube,
          cfg.tiltedOffset
        )}
      />
      {/* Top-right: crisp white cube */}
      <span className={cn("block bg-white", cfg.cube)} />
      {/* Bottom-left: crisp white cube */}
      <span className={cn("block bg-white", cfg.cube)} />
      {/* Bottom-right: crisp white cube */}
      <span className={cn("block bg-white", cfg.cube)} />
    </span>
  );
}
