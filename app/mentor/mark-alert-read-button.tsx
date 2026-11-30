"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markAlertReadAction } from "@/app/mentor/actions";
import { ALERTS_UPDATED_EVENT } from "@/components/alert-bell";

export function MarkAlertReadButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  async function handleMarkRead() {
    setLoading(true);
    const res = await markAlertReadAction(alertId);
    setLoading(false);
    if (res.ok) {
      window.dispatchEvent(
        new CustomEvent(ALERTS_UPDATED_EVENT, { detail: { readId: alertId } })
      );
      router.refresh();
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleMarkRead}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      Mark read
    </Button>
  );
}
