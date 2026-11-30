"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { requestAccountDeletionAction } from "@/app/student/actions";

export function RequestDeletionButton({
  hasPending,
}: {
  hasPending: boolean;
}) {
  const [pending, setPending] = React.useState(false);
  const [done, setDone] = React.useState(hasPending);
  const [msg, setMsg] = React.useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setMsg(null);
    const res = await requestAccountDeletionAction();
    setPending(false);
    if (res.ok) {
      setDone(true);
      setMsg("Your deletion request has been submitted for admin review.");
    } else {
      setMsg(res.error);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending || done}
        onClick={handleClick}
      >
        {done
          ? "Deletion request pending"
          : pending
          ? "Submitting..."
          : "Request data deletion"}
      </Button>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
    </div>
  );
}
