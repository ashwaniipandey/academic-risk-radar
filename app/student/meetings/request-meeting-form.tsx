"use client";

import * as React from "react";
import { requestMeetingAction } from "@/app/student/actions";

export function RequestMeetingForm() {
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    const result = await requestMeetingAction(message);
    if (result.ok) {
      setStatus("success");
      setMessage("");
    } else {
      setStatus("error");
      setErrorMsg(result.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Let your mentor know what you'd like to discuss…"
        rows={3}
        maxLength={500}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        required
        minLength={5}
        disabled={status === "loading"}
      />
      {status === "error" && (
        <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
      )}
      {status === "success" && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">
          ✓ Your mentor has been notified. They will get back to you soon!
        </p>
      )}
      <button
        type="submit"
        disabled={status === "loading"}
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
      >
        {status === "loading" ? "Sending…" : "Request a meeting"}
      </button>
    </form>
  );
}
