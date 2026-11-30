"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recalculateNowAction } from "@/app/admin/risk/actions";

export function RecalculateButton() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);

  async function handleClick() {
    setLoading(true);
    setMessage(null);
    const res = await recalculateNowAction();
    setLoading(false);

    if (!res.ok) {
      setMessage({ ok: false, text: res.error });
      return;
    }

    router.refresh();

    if (res.status === "SKIPPED") {
      setMessage({
        ok: true,
        text: `Skipped: ${res.reason ?? "Outside academic calendar window"}`,
      });
      return;
    }

    setMessage({
      ok: true,
      text: `Completed: ${res.processed} processed, ${res.failed} failed.`,
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button onClick={handleClick} disabled={loading} size="sm">
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
        )}
        {loading ? "Recalculating..." : "Recalculate now"}
      </Button>
      {message && (
        <p
          role="status"
          className={`text-xs ${
            message.ok
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-destructive"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
