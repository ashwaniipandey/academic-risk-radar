"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { sendMentorReminderAction } from "@/app/hod/actions";

export function SendReminderButton({
  studentId,
  disabled,
}: {
  studentId: string;
  disabled?: boolean;
}) {
  const [status, setStatus] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = React.useState("");

  async function handleClick() {
    setStatus("sending");
    setError("");
    const res = await sendMentorReminderAction(studentId);
    if (res.ok) {
      setStatus("sent");
    } else {
      setStatus("error");
      setError(res.error);
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled || status === "sending" || status === "sent"}
        onClick={handleClick}
      >
        {status === "sending"
          ? "Sending..."
          : status === "sent"
          ? "Reminder sent"
          : "Send reminder to mentor"}
      </Button>
      {status === "error" && (
        <span className="text-[11px] text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
