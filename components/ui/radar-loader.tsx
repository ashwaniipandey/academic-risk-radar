import { cn } from "@/lib/utils";

interface RadarLoaderProps {
  label?: string;
  showSkeletons?: boolean;
  className?: string;
}

export function RadarLoader({
  label = "SYNCHRONIZING ACADEMIC RADAR...",
  showSkeletons = false,
  className,
}: RadarLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "relative flex min-h-[60vh] w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#09090B] px-4 py-12 text-[#F8F8FA]",
        className
      )}
    >
      {/* Ambient radar radial glow & subtle scanline backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 backdrop-blur-xs"
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(236, 245, 155, 0.06) 0%, rgba(134, 239, 172, 0.025) 36%, transparent 70%), repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.018) 0px, rgba(255, 255, 255, 0.018) 1px, transparent 1px, transparent 4px)",
        }}
      />

      {/* 3D Gyroscopic Radar Spinner */}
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

      {/* Optional shimmering Bento skeleton cards */}
      {showSkeletons && (
        <div
          aria-hidden="true"
          className="relative z-10 mt-10 grid w-full max-w-4xl gap-4 sm:grid-cols-3"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="animate-pulse space-y-3 rounded-2xl border border-[#27272A] bg-[#111116] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-3 w-20 rounded-full bg-white/[0.08]" />
                <div
                  className={cn(
                    "h-2.5 w-8 rounded-full",
                    idx === 0
                      ? "bg-[#ECF59B]/25"
                      : idx === 1
                        ? "bg-[#86EFAC]/25"
                        : "bg-white/10"
                  )}
                />
              </div>
              <div className="h-7 w-24 rounded-xl bg-white/[0.08]" />
              <div className="h-2.5 w-full rounded-full bg-white/[0.05]" />
            </div>
          ))}
        </div>
      )}

      <span className="sr-only">{label}</span>
    </div>
  );
}
