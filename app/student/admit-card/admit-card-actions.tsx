"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Printer, Send } from "lucide-react";
import { submitCondonationRequestAction } from "@/app/student/actions";

export function PrintHallTicketButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print inline-flex items-center gap-2 rounded-full bg-[#ECF59B] px-5 py-2 text-xs font-semibold text-[#09090B] hover:bg-white transition-colors"
    >
      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      Print / Download Hall Ticket
    </button>
  );
}

export function CondonationRequestForm({
  existingReason,
  existingStatus,
}: {
  existingReason?: string | null;
  existingStatus?: string | null;
}) {
  const router = useRouter();
  const [reason, setReason] = React.useState(existingReason ?? "");
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await submitCondonationRequestAction(reason);
    setBusy(false);

    if (res.ok) {
      setSuccessMsg("Condonation request submitted to your Department HOD.");
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-2">
      <div className="space-y-1.5">
        <label
          htmlFor="condonation-reason"
          className="block text-xs font-medium text-white/80"
        >
          Medical / Duty Proof Reason{" "}
          {existingStatus === "PENDING" && (
            <span className="font-mono text-[11px] text-[#ECF59B]">
              (Pending HOD Review)
            </span>
          )}
        </label>
        <textarea
          id="condonation-reason"
          required
          minLength={5}
          maxLength={500}
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Medical leave 12-16 Oct (hospital certificate attached at HOD office) or Sports OD"
          disabled={busy}
          className="w-full resize-none rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none"
        />
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-rose-300">
          {errorMsg}
        </p>
      )}

      {successMsg && (
        <p
          role="status"
          className="flex items-center gap-1.5 text-xs font-medium text-emerald-300"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {successMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-full bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-50"
      >
        <Send className="h-3.5 w-3.5" aria-hidden="true" />
        {busy
          ? "Submitting…"
          : existingStatus === "PENDING"
            ? "Update Condonation Reason"
            : "Submit Condonation Request"}
      </button>
    </form>
  );
}
