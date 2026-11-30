import { cn } from "@/lib/utils";

interface RadarLoaderProps {
  label?: string;
  /** Kept for caller compatibility; skeleton cards are intentionally omitted for a clean full-screen focus. */
  showSkeletons?: boolean;
  className?: string;
}

export function RadarLoader({
  label = "SYNCHRONIZING ACADEMIC RADAR...",
  className,
}: RadarLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "relative flex h-full min-h-screen w-full flex-col items-center justify-center bg-[#09090B] px-4 py-8 text-[#F8F8FA]",
        className
      )}
    >
      {/* Seamless full-screen ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(236, 245, 155, 0.06) 0%, transparent 70%)",
        }}
      />

      {/* Centered 3D Gyroscopic Radar Spinner */}
      <div
        aria-hidden="true"
        className="perspective-1200 relative z-10 flex h-28 w-28 items-center justify-center"
      >
        {/* Ring 1: Outer glowing Butter-Lime ring */}
        <div
          className="radar-spin-outer preserve-3d absolute inset-0 rounded-full border-2 border-[#ECF59B]/80 border-t-transparent"
          style={{
            boxShadow:
              "0 0 22px rgba(236, 245, 155, 0.25), inset 0 0 12px rgba(236, 245, 155, 0.12)",
          }}
        />

        {/* Ring 2: Middle 60deg tilted mint ring spinning in reverse */}
        <div
          className="radar-spin-middle preserve-3d absolute inset-3 rounded-full border-2 border-[#86EFAC]/85 border-b-transparent"
          style={{
            boxShadow: "0 0 16px rgba(134, 239, 172, 0.22)",
          }}
        />

        {/* Subtle inner crosshair ring */}
        <div className="absolute inset-7 rounded-full border border-dashed border-white/15" />

        {/* Ring 3: Inner core glowing dot */}
        <div
          className="radar-pulse-core h-3.5 w-3.5 rounded-full bg-[#ECF59B]"
          style={{
            boxShadow:
              "0 0 14px rgba(236, 245, 155, 0.9), 0 0 28px rgba(134, 239, 172, 0.55)",
          }}
        />
      </div>

      {/* Status label */}
      <p className="relative z-10 mt-6 animate-pulse text-center font-mono text-[11px] tracking-widest uppercase text-[#A1A1AA] sm:text-xs">
        {label}
      </p>

      {/* Sleek 180px pulsing/sliding progress track */}
      <div
        aria-hidden="true"
        className="relative z-10 mt-4 h-1 w-[180px] overflow-hidden rounded-full bg-[#27272A]"
      >
        <div
          className="radar-progress-slide h-full w-1/2 rounded-full bg-[#ECF59B]"
          style={{
            boxShadow: "0 0 10px rgba(236, 245, 155, 0.5)",
          }}
        />
      </div>

      <span className="sr-only">{label}</span>
    </div>
  );
}
