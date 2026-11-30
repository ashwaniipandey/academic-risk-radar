"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { updateEscalationStatusAction } from "@/app/hod/actions";

export function EscalationStatusForm({
  escalationId,
  currentStatus,
}: {
  escalationId: string;
  currentStatus: string;
}) {
  const [status, setStatus] = React.useState(currentStatus);
  const [note, setNote] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  if (status === "RESOLVED") {
    return (
      <p className="text-xs text-emerald-700 dark:text-emerald-400">
        Escalation resolved.
      </p>
    );
  }

  async function submitStatus(nextStatus: "ACKNOWLEDGED" | "RESOLVED") {
    setPending(true);
    setFeedback(null);
    const res = await updateEscalationStatusAction({
      escalationId,
      status: nextStatus,
      responseNote: note,
    });
    setPending(false);
    if (res.ok) {
      setStatus(nextStatus);
      setNote("");
      setFeedback({
        type: "ok",
        text: `Updated to ${nextStatus}. Mentor notified.`,
      });
    } else {
      setFeedback({ type: "error", text: res.error });
    }
  }

  return (
    <div className="space-y-2 pt-2 border-t border-border">
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add HOD response note for the mentor..."
        rows={2}
        maxLength={1000}
        disabled={pending}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring resize-none"
      />
      <div className="flex items-center gap-2 flex-wrap">
        {status === "PENDING" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => submitStatus("ACKNOWLEDGED")}
          >
            Acknowledge
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          disabled={pending}
          onClick={() => submitStatus("RESOLVED")}
        >
          Resolve
        </Button>
        {feedback && (
          <span
            className={`text-xs ${
              feedback.type === "ok"
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {feedback.text}
          </span>
        )}
      </div>
    </div>
  );
}
