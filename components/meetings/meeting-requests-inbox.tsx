"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  MapPin,
  XCircle,
} from "lucide-react";
import type { MeetingRequestStatus } from "@prisma/client";
import type {
  RespondMeetingRequestInput,
  StaffMeetingRequestItem,
} from "@/lib/meetings/service";
import { MEETING_STATUS_STYLES } from "@/lib/meetings/constants";
import { RiskBadge } from "@/components/risk-badge";
import { Badge } from "@/components/ui/badge";

type FilterValue = "ALL" | MeetingRequestStatus;
type ActionMode = "APPROVED" | "RESCHEDULED" | "DECLINED" | "COMPLETED";

const FILTER_OPTIONS: { value: FilterValue; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "RESCHEDULED", label: "Rescheduled" },
  { value: "DECLINED", label: "Declined" },
  { value: "COMPLETED", label: "Completed" },
];

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

interface MeetingRequestsInboxProps {
  requests: StaffMeetingRequestItem[];
  portalBase: "mentor" | "hod";
  onRespond: (
    input: RespondMeetingRequestInput
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  emptyHint?: string;
}

export function MeetingRequestsInbox({
  requests,
  portalBase,
  onRespond,
  emptyHint = "Students can send meeting requests directly from their portal.",
}: MeetingRequestsInboxProps) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<FilterValue>("ALL");
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<ActionMode>("APPROVED");
  const [scheduledDate, setScheduledDate] = React.useState("");
  const [venueOrLink, setVenueOrLink] = React.useState("");
  const [responseNote, setResponseNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [feedbackId, setFeedbackId] = React.useState<string | null>(null);

  const counts = React.useMemo(() => {
    const map: Record<FilterValue, number> = {
      ALL: requests.length,
      PENDING: 0,
      APPROVED: 0,
      RESCHEDULED: 0,
      DECLINED: 0,
      COMPLETED: 0,
    };
    for (const r of requests) {
      map[r.status] += 1;
    }
    return map;
  }, [requests]);

  const visibleRequests = React.useMemo(() => {
    if (filter === "ALL") return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  function openPanel(req: StaffMeetingRequestItem, nextMode: ActionMode) {
    setActiveId(req.id);
    setMode(nextMode);
    setScheduledDate(
      toDatetimeLocalValue(req.scheduledDate ?? req.preferredDate)
    );
    setVenueOrLink(req.venueOrLink ?? "");
    setResponseNote(req.responseNote ?? "");
    setErrorMsg("");
    setFeedbackId(null);
  }

  function closePanel() {
    setActiveId(null);
    setErrorMsg("");
  }

  async function handleSubmit(e: React.FormEvent, requestId: string) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    const result = await onRespond({
      requestId,
      status: mode,
      scheduledDate:
        mode === "APPROVED" || mode === "RESCHEDULED"
          ? scheduledDate || undefined
          : undefined,
      venueOrLink: venueOrLink.trim() || undefined,
      responseNote: responseNote.trim() || undefined,
    });

    setSubmitting(false);

    if (result.ok) {
      setActiveId(null);
      setFeedbackId(requestId);
      router.refresh();
    } else {
      setErrorMsg(result.error);
    }
  }

  return (
    <div className="space-y-5">
      {/* Filter Pills */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter meeting requests by status"
      >
        {FILTER_OPTIONS.map((opt) => {
          const isActive = filter === opt.value;
          const count = counts[opt.value];
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(opt.value)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/40 ${
                isActive
                  ? "border-[#ECF59B]/60 bg-[#ECF59B]/15 text-[#ECF59B]"
                  : "border-white/10 bg-[#111116] text-white/70 hover:border-white/25 hover:text-white"
              }`}
            >
              <span>{opt.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  opt.value === "PENDING" && count > 0
                    ? "bg-[#ECF59B] text-[#09090B] font-semibold"
                    : "bg-white/10 text-white/80"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {visibleRequests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/12 bg-[#111116] px-6 py-12 text-center">
          <Inbox className="mx-auto mb-3 h-7 w-7 text-white/35" aria-hidden="true" />
          <p className="text-sm font-semibold text-white">
            {filter === "ALL"
              ? "No meeting requests yet"
              : `No ${filter.toLowerCase()} meeting requests`}
          </p>
          <p className="mt-1 text-xs text-white/50">{emptyHint}</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {visibleRequests.map((req) => {
            const statusStyle = MEETING_STATUS_STYLES[req.status];
            const isEditing = activeId === req.id;
            const requiresSchedule =
              mode === "APPROVED" || mode === "RESCHEDULED";

            return (
              <li
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#111116] p-5 space-y-4"
              >
                {/* Header row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/${portalBase}/students/${req.student.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-white hover:text-[#ECF59B] transition-colors"
                      >
                        {req.student.name}
                        <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                      </Link>
                      <RiskBadge level={req.student.riskLevel} />
                      {req.student.regNo && (
                        <Badge
                          variant="outline"
                          className="border-white/15 bg-white/[0.03] font-mono text-[10px] text-white/75"
                        >
                          {req.student.regNo}
                        </Badge>
                      )}
                      {req.student.department && (
                        <Badge
                          variant="outline"
                          className="border-white/15 bg-white/[0.03] text-[10px] text-white/70"
                        >
                          {req.student.department}
                          {req.student.section ? ` · Sec ${req.student.section}` : ""}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-white/45">
                      {req.student.email} · Requested {formatDateTime(req.createdAt)}
                    </p>
                  </div>

                  <Badge
                    variant="outline"
                    className={`text-[11px] font-medium ${statusStyle.className}`}
                  >
                    {statusStyle.label}
                  </Badge>
                </div>

                {/* Request body */}
                <div className="rounded-xl border border-white/8 bg-[#0B0B10] p-4 space-y-2">
                  <p className="text-sm font-semibold text-[#ECF59B]">{req.topic}</p>
                  <p className="text-xs leading-relaxed text-white/80">{req.message}</p>
                  {req.preferredDate && (
                    <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-white/55">
                      <Clock className="h-3.5 w-3.5 text-white/45" aria-hidden="true" />
                      Student preferred: {formatDateTime(req.preferredDate)}
                    </p>
                  )}
                </div>

                {/* Existing confirmation / response summary */}
                {(req.scheduledDate || req.venueOrLink || req.responseNote) && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-1.5 text-xs">
                    {req.scheduledDate && (
                      <p className="flex items-center gap-1.5 font-medium text-emerald-300">
                        <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Scheduled: {formatDateTime(req.scheduledDate)}
                      </p>
                    )}
                    {req.venueOrLink && (
                      <p className="flex items-center gap-1.5 text-white/80">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C4E1F9]" aria-hidden="true" />
                        Venue / Link: {req.venueOrLink}
                      </p>
                    )}
                    {req.responseNote && (
                      <p className="border-l-2 border-[#ECF59B]/50 pl-2.5 text-white/70">
                        {req.responseNote}
                      </p>
                    )}
                  </div>
                )}

                {feedbackId === req.id && (
                  <p role="status" className="text-xs text-emerald-300">
                    ✓ Response saved and student notified.
                  </p>
                )}

                {/* Action Triggers */}
                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {req.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => openPanel(req, "APPROVED")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF59B] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 transition-colors"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Approve &amp; Schedule
                      </button>
                    )}
                    {(req.status === "PENDING" ||
                      req.status === "APPROVED" ||
                      req.status === "RESCHEDULED") && (
                      <button
                        type="button"
                        onClick={() => openPanel(req, "RESCHEDULED")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C4E1F9]/35 bg-[#C4E1F9]/10 px-3 py-1.5 text-xs font-medium text-[#C4E1F9] hover:bg-[#C4E1F9]/20 transition-colors"
                      >
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        Reschedule
                      </button>
                    )}
                    {(req.status === "APPROVED" || req.status === "RESCHEDULED") && (
                      <button
                        type="button"
                        onClick={() => openPanel(req, "COMPLETED")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Mark Completed
                      </button>
                    )}
                    {(req.status === "PENDING" ||
                      req.status === "APPROVED" ||
                      req.status === "RESCHEDULED") && (
                      <button
                        type="button"
                        onClick={() => openPanel(req, "DECLINED")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Decline
                      </button>
                    )}
                  </div>
                )}

                {/* Inline Response Form */}
                {isEditing && (
                  <form
                    onSubmit={(e) => handleSubmit(e, req.id)}
                    className="rounded-xl border border-[#ECF59B]/30 bg-[#09090B] p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#ECF59B]">
                        {mode === "APPROVED" && "Approve & Schedule Meeting"}
                        {mode === "RESCHEDULED" && "Reschedule Meeting"}
                        {mode === "DECLINED" && "Decline Meeting Request"}
                        {mode === "COMPLETED" && "Mark Meeting Completed"}
                      </p>
                      <button
                        type="button"
                        onClick={closePanel}
                        className="text-xs text-white/50 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>

                    {requiresSchedule && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label
                            htmlFor={`scheduled-${req.id}`}
                            className="block text-xs font-medium text-white/75"
                          >
                            Scheduled Date &amp; Time <span className="text-rose-400">*</span>
                          </label>
                          <input
                            id={`scheduled-${req.id}`}
                            type="datetime-local"
                            value={scheduledDate}
                            onChange={(e) => setScheduledDate(e.target.value)}
                            required
                            disabled={submitting}
                            className="w-full rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`venue-${req.id}`}
                            className="block text-xs font-medium text-white/75"
                          >
                            Venue or Meeting Link
                          </label>
                          <input
                            id={`venue-${req.id}`}
                            type="text"
                            value={venueOrLink}
                            onChange={(e) => setVenueOrLink(e.target.value)}
                            placeholder="e.g. Block 3 Cabin 204 or Google Meet link"
                            maxLength={200}
                            disabled={submitting}
                            className="w-full rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`note-${req.id}`}
                        className="block text-xs font-medium text-white/75"
                      >
                        Response Note to Student{" "}
                        <span className="text-white/40">(Optional)</span>
                      </label>
                      <textarea
                        id={`note-${req.id}`}
                        rows={2}
                        value={responseNote}
                        onChange={(e) => setResponseNote(e.target.value)}
                        placeholder={
                          mode === "DECLINED"
                            ? "Reason for declining or suggested next step…"
                            : "Instructions or agenda notes for the student…"
                        }
                        maxLength={500}
                        disabled={submitting}
                        className="w-full resize-none rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
                      />
                    </div>

                    {errorMsg && (
                      <p role="alert" className="text-xs text-rose-300">
                        {errorMsg}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={closePanel}
                        disabled={submitting}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/70 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-[#ECF59B] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
                      >
                        {submitting ? "Saving…" : "Confirm Response"}
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
