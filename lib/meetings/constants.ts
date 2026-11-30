import type { MeetingRequestStatus } from "@prisma/client";

export const MEETING_TOPICS = [
  "Attendance Recovery",
  "CA / Exam Guidance",
  "Personal / Hostel Support",
  "UMC / Discipline Clarification",
  "Career & Academic Plan",
  "Other",
] as const;

export const MEETING_STATUS_STYLES: Record<
  MeetingRequestStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "border-[#ECF59B]/35 bg-[#ECF59B]/10 text-[#ECF59B]",
  },
  APPROVED: {
    label: "Approved",
    className: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  },
  RESCHEDULED: {
    label: "Rescheduled",
    className: "border-[#C4E1F9]/35 bg-[#C4E1F9]/10 text-[#C4E1F9]",
  },
  DECLINED: {
    label: "Declined",
    className: "border-rose-500/35 bg-rose-500/10 text-rose-300",
  },
  COMPLETED: {
    label: "Completed",
    className: "border-white/15 bg-white/5 text-white/70",
  },
};
