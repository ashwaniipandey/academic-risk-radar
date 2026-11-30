"use client";

import * as React from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MentorAlertItem } from "@/lib/mentor/queries";

export function MentorAlertBell({ alerts }: { alerts: MentorAlertItem[] }) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-risk-high px-1 text-[10px] font-semibold text-primary-foreground">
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
            <span>Unread Alerts</span>
            <span className="text-muted-foreground">{alerts.length}</span>
          </div>
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No unread alerts.
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-border">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/mentor/students/${a.studentId}`}
                    onClick={() => setOpen(false)}
                    className="block rounded px-2 py-2 text-xs hover:bg-muted/60 space-y-0.5"
                  >
                    <p className="font-medium text-foreground">{a.studentName}</p>
                    <p className="text-muted-foreground line-clamp-2">{a.message}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
