"use client";

import * as React from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StudentAlertItem } from "@/lib/student/queries";
import { markMyAlertReadAction } from "@/app/student/actions";

export function StudentAlertBell({ initialAlerts }: { initialAlerts: StudentAlertItem[] }) {
  const [alerts, setAlerts] = React.useState<StudentAlertItem[]>(initialAlerts);
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function dismiss(id: string) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    await markMyAlertReadAction(id);
  }

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Unread alerts (${alerts.length})`}
        aria-expanded={open}
        className="relative"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {alerts.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </Button>

      {open && (
        <div
          role="region"
          aria-label="Recent alerts"
          className="absolute right-0 mt-2 w-80 rounded-md border border-border bg-card p-2 shadow-sm z-50"
        >
          <div className="px-2 py-1.5 text-xs font-semibold border-b border-border flex items-center justify-between">
            <span>Messages from your Mentor</span>
            <span className="text-muted-foreground">{alerts.length}</span>
          </div>
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              You&apos;re all caught up! No new messages.
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-border">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-start gap-2 px-2 py-2">
                  <p className="flex-1 text-xs text-foreground">{a.message}</p>
                  <button
                    onClick={() => dismiss(a.id)}
                    className="shrink-0 text-[10px] text-muted-foreground hover:text-foreground underline"
                    aria-label="Mark as read"
                  >
                    Dismiss
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
