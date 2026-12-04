import { AlertTriangle } from "lucide-react";
import type { BacklogSummary } from "@/lib/attendance";

export function BacklogAlertBanner({ backlog }: { backlog: BacklogSummary }) {
  if (!backlog.hasBacklog) return null;

  const codesLabel =
    backlog.pendingSubjectCodes.length > 0
      ? backlog.pendingSubjectCodes.join(", ")
      : `${backlog.totalSemesterBacklogs} semester backlog(s)`;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#FF8C73]/45 bg-[#FF8C73]/10 px-4 py-3.5 text-sm text-[#FFD5CC] shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-[#FF8C73]"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-[#FF8C73] uppercase sm:text-sm">
            Active Backlog / Re-appear Notice
          </p>
          <p className="text-xs leading-relaxed text-white/90 sm:text-sm">
            Active Backlog / Re-appear Notice: You have 1 or more pending subjects (
            <span className="font-mono font-semibold text-[#ECF59B]">
              {codesLabel}
            </span>
            ). Contact your department office or mentor to enroll in the remedial /
            re-appear exam window.
          </p>
        </div>
      </div>
    </div>
  );
}
