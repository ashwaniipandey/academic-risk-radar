"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, CalendarClock, CheckCircle2, Send, UserCheck } from "lucide-react";
import { createMeetingRequestAction } from "@/app/student/actions";
import { MEETING_TOPICS } from "@/lib/meetings/constants";

interface RequestMeetingFormProps {
  mentorInfo: { name: string } | null;
  hodInfo: { name: string; department: string | null } | null;
}

export function RequestMeetingForm({
  mentorInfo,
  hodInfo,
}: RequestMeetingFormProps) {
  const router = useRouter();
  const [targetRole, setTargetRole] = React.useState<"MENTOR" | "HOD">(
    mentorInfo ? "MENTOR" : "HOD"
  );
  const [topic, setTopic] = React.useState<string>(MEETING_TOPICS[0]);
  const [preferredDate, setPreferredDate] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  const targetAvailable =
    targetRole === "MENTOR" ? Boolean(mentorInfo) : Boolean(hodInfo);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!targetAvailable) {
      setStatus("error");
      setErrorMsg(
        targetRole === "MENTOR"
          ? "No mentor is currently assigned to your account."
          : "No active Department HOD could be matched."
      );
      return;
    }

    setStatus("loading");
    setErrorMsg("");
    setSuccessMsg("");

    const result = await createMeetingRequestAction({
      targetRole,
      topic: topic.trim(),
      message: message.trim(),
      preferredDate: preferredDate || undefined,
    });

    if (result.ok) {
      setStatus("success");
      setSuccessMsg(
        targetRole === "MENTOR"
          ? `Request sent to your mentor (${mentorInfo?.name ?? "Mentor"}).`
          : `Request sent to Department HOD (${hodInfo?.name ?? "HOD"}).`
      );
      setMessage("");
      setPreferredDate("");
      router.refresh();
    } else {
      setStatus("error");
      setErrorMsg(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Segmented Recipient Selector */}
      <div className="space-y-2">
        <span className="block text-xs font-medium uppercase tracking-wider text-white/60">
          Request Recipient
        </span>
        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          role="group"
          aria-label="Choose meeting recipient"
        >
          <button
            type="button"
            aria-pressed={targetRole === "MENTOR"}
            onClick={() => {
              setTargetRole("MENTOR");
              setStatus("idle");
              setErrorMsg("");
            }}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/50 ${
              targetRole === "MENTOR"
                ? "border-[#ECF59B]/60 bg-[#ECF59B]/10 text-white"
                : "border-white/10 bg-[#0B0B10] text-white/75 hover:border-white/25"
            }`}
          >
            <UserCheck
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                targetRole === "MENTOR" ? "text-[#ECF59B]" : "text-white/50"
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold">My Mentor</p>
              <p className="mt-0.5 truncate text-xs text-white/60">
                {mentorInfo ? mentorInfo.name : "Not assigned yet"}
              </p>
            </div>
          </button>

          <button
            type="button"
            aria-pressed={targetRole === "HOD"}
            onClick={() => {
              setTargetRole("HOD");
              setStatus("idle");
              setErrorMsg("");
            }}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/50 ${
              targetRole === "HOD"
                ? "border-[#ECF59B]/60 bg-[#ECF59B]/10 text-white"
                : "border-white/10 bg-[#0B0B10] text-white/75 hover:border-white/25"
            }`}
          >
            <Building2
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                targetRole === "HOD" ? "text-[#ECF59B]" : "text-white/50"
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Department HOD</p>
              <p className="mt-0.5 truncate text-xs text-white/60">
                {hodInfo
                  ? `${hodInfo.name}${hodInfo.department ? ` · ${hodInfo.department}` : ""}`
                  : "No active HOD for your department"}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Topic Presets + Editable Input */}
      <div className="space-y-2.5">
        <label
          htmlFor="meeting-topic"
          className="block text-xs font-medium uppercase tracking-wider text-white/60"
        >
          Topic
        </label>
        <div className="flex flex-wrap gap-1.5">
          {MEETING_TOPICS.map((preset) => {
            const active = topic === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(preset)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[#ECF59B]/60 bg-[#ECF59B]/15 text-[#ECF59B]"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white"
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
        <input
          id="meeting-topic"
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter meeting topic…"
          minLength={3}
          maxLength={120}
          required
          disabled={status === "loading"}
          className="w-full rounded-lg border border-white/12 bg-[#0B0B10] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
        />
      </div>

      {/* Preferred Date/Time */}
      <div className="space-y-2">
        <label
          htmlFor="meeting-preferred-date"
          className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-white/60"
        >
          <CalendarClock className="h-3.5 w-3.5 text-white/50" aria-hidden="true" />
          Preferred Date &amp; Time <span className="text-white/35">(Optional)</span>
        </label>
        <input
          id="meeting-preferred-date"
          type="datetime-local"
          value={preferredDate}
          onChange={(e) => setPreferredDate(e.target.value)}
          disabled={status === "loading"}
          className="w-full rounded-lg border border-white/12 bg-[#0B0B10] px-3 py-2 text-sm text-white focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30 sm:max-w-xs"
        />
      </div>

      {/* Message */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="meeting-message"
            className="block text-xs font-medium uppercase tracking-wider text-white/60"
          >
            Context / Message
          </label>
          <span className="text-[11px] font-mono text-white/40">
            {message.length}/1000
          </span>
        </div>
        <textarea
          id="meeting-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Briefly explain what you'd like to discuss or resolve…"
          rows={3}
          minLength={5}
          maxLength={1000}
          required
          disabled={status === "loading"}
          className="w-full resize-none rounded-lg border border-white/12 bg-[#0B0B10] px-3 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
        />
      </div>

      {status === "error" && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {status === "success" && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-white/45">
          {targetAvailable
            ? "Your request will be tracked below and updated when confirmed."
            : "Selected recipient is currently unavailable."}
        </p>
        <button
          type="submit"
          disabled={status === "loading" || !targetAvailable}
          className="inline-flex items-center gap-2 rounded-lg bg-[#ECF59B] px-4 py-2 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#ECF59B]/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {status === "loading" ? "Sending Request…" : "Send Meeting Request"}
        </button>
      </div>
    </form>
  );
}
