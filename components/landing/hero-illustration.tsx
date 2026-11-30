export function HeroIllustration() {
  return (
    <div className="relative [perspective:1200px]">
      {/* Background blur circles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 -left-8 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-8 h-48 w-48 rounded-full bg-primary/20 blur-3xl"
      />

      <figure
        aria-label="Dashboard preview illustration showing risk tiers, trend line, and cohort bars"
        className="relative rounded-2xl border border-border/40 bg-[var(--deep-panel)] text-[var(--deep-panel-foreground)] p-5 space-y-4 shadow-[var(--shadow-lg)] transition-transform duration-300 ease-out [transform:rotateY(-6deg)_rotateX(3deg)] hover:[transform:rotateY(0deg)_rotateX(0deg)] motion-reduce:[transform:none] motion-reduce:transition-none"
      >
        <div className="flex items-center justify-between border-b border-border/20 pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--deep-panel-foreground)]/80">
            Portal Preview
          </span>
          <span className="rounded border border-border/30 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[var(--deep-panel-foreground)]">
            Illustration
          </span>
        </div>

        {/* Risk badge row: Low / Medium / High */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-md border border-risk-low/30 bg-risk-low/20 px-2.5 py-2">
            <div className="text-[11px] font-medium text-green-300">
              Low Risk
            </div>
            <div className="mt-1 text-base font-semibold tabular-nums text-white">64%</div>
          </div>
          <div className="rounded-md border border-risk-medium/30 bg-risk-medium/20 px-2.5 py-2">
            <div className="text-[11px] font-medium text-amber-300">
              Medium Risk
            </div>
            <div className="mt-1 text-base font-semibold tabular-nums text-white">24%</div>
          </div>
          <div className="rounded-md border border-risk-high/30 bg-risk-high/20 px-2.5 py-2">
            <div className="text-[11px] font-medium text-red-300">
              High Risk
            </div>
            <div className="mt-1 text-base font-semibold tabular-nums text-white">12%</div>
          </div>
        </div>

        {/* Inline SVG trend line */}
        <div className="rounded-md border border-border/20 bg-black/20 p-3">
          <div className="mb-2 flex items-center justify-between text-xs text-[var(--deep-panel-foreground)]/70">
            <span>Risk Score Trend</span>
            <span>6-Month Window</span>
          </div>
          <svg
            viewBox="0 0 280 76"
            className="h-20 w-full overflow-visible"
            role="img"
            aria-label="Illustrative downward risk trend line"
          >
            <line
              x1="0"
              y1="20"
              x2="280"
              y2="20"
              className="stroke-white/10"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <line
              x1="0"
              y1="48"
              x2="280"
              y2="48"
              className="stroke-white/10"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <polyline
              fill="none"
              className="stroke-primary"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points="10,22 64,18 118,30 172,38 226,50 270,58"
            />
            {[
              [10, 22],
              [64, 18],
              [118, 30],
              [172, 38],
              [226, 50],
              [270, 58],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="3.5"
                className="fill-primary stroke-[var(--deep-panel)]"
                strokeWidth="1.5"
              />
            ))}
          </svg>
        </div>

        {/* Cohort bar indicators */}
        <div className="space-y-2">
          <div className="text-xs text-[var(--deep-panel-foreground)]/70">
            Factor Breakdown
          </div>
          <div className="space-y-1.5">
            {[
              { label: "Attendance", width: "78%" },
              { label: "Internal Marks", width: "62%" },
              { label: "Assignments", width: "85%" },
            ].map((bar) => (
              <div key={bar.label} className="grid grid-cols-[96px_1fr] items-center gap-2 text-xs">
                <span className="text-[var(--deep-panel-foreground)]/80">{bar.label}</span>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: bar.width }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </figure>
    </div>
  );
}
