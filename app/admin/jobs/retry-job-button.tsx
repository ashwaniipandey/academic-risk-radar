"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { retryRiskJobAction } from "@/app/admin/jobs/actions";

export function RetryJobButton({ jobId }: { jobId: string }) {
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);

  async function handleRetry() {
    setLoading(true);
    setMsg(null);
    const res = await retryRiskJobAction(jobId);
    setLoading(false);
    setMsg(res.ok ? `Retried (${res.status})` : res.error);
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={loading}
        onClick={handleRetry}
      >
        {loading ? "Retrying..." : "Retry"}
      </Button>
      {msg && <span className="text-[11px] text-muted-foreground">{msg}</span>}
    </div>
  );
}
