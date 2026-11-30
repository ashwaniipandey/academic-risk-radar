export function PortalSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading portal content"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-2xl bg-white/[0.07]" />
        <div className="h-4 w-80 max-w-full rounded-2xl bg-white/[0.07]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="rounded-[22px] border border-white/10 bg-[#111116] p-4 space-y-3"
          >
            <div className="h-4 w-24 rounded-2xl bg-white/[0.07]" />
            <div className="h-8 w-16 rounded-2xl bg-white/[0.07]" />
          </div>
        ))}
      </div>

      <div className="rounded-[22px] border border-white/10 bg-[#111116] p-4 space-y-3">
        <div className="h-5 w-40 rounded-2xl bg-white/[0.07]" />
        <div className="h-10 w-full rounded-2xl bg-white/[0.07]" />
        <div className="h-10 w-full rounded-2xl bg-white/[0.07]" />
        <div className="h-10 w-full rounded-2xl bg-white/[0.07]" />
      </div>

      <span className="sr-only">Loading...</span>
    </div>
  );
}
