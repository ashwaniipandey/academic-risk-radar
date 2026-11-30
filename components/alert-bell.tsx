"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchMyUnreadAlertsAction,
  markAllOwnAlertsReadAction,
  markOwnAlertReadAction,
  type HeaderAlertItem,
} from "@/app/actions/alerts";

export const ALERTS_UPDATED_EVENT = "arr:alerts-updated";

interface AlertBellProps {
  role: Role;
  initialAlerts?: HeaderAlertItem[];
}

function getAlertHref(role: Role, alert: HeaderAlertItem): string | null {
  if (!alert.studentId) return null;
  if (role === "MENTOR") return `/mentor/students/${alert.studentId}`;
  if (role === "HOD") {
    return alert.message.startsWith("Escalation")
      ? "/hod/escalations"
      : `/hod/students/${alert.studentId}`;
  }
  return null;
}

export function AlertBell({ role, initialAlerts }: AlertBellProps) {
  const router = useRouter();
  const [alerts, setAlerts] = React.useState<HeaderAlertItem[]>(
    initialAlerts ?? []
  );
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (initialAlerts !== undefined) {
      setAlerts(initialAlerts);
      return;
    }

    let cancelled = false;
    fetchMyUnreadAlertsAction().then((res) => {
      if (!cancelled && res.ok) {
        setAlerts(res.alerts);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialAlerts]);

  React.useEffect(() => {
    function handleAlertsUpdated(e: Event) {
      const detail = (e as CustomEvent<{ readId?: string; readAll?: boolean }>)
        .detail;
      if (detail?.readAll) {
        setAlerts([]);
        return;
      }
      if (detail?.readId) {
        setAlerts((prev) => prev.filter((a) => a.id !== detail.readId));
        return;
      }
      fetchMyUnreadAlertsAction().then((res) => {
        if (res.ok) setAlerts(res.alerts);
      });
    }

    window.addEventListener(ALERTS_UPDATED_EVENT, handleAlertsUpdated);
    return () =>
      window.removeEventListener(ALERTS_UPDATED_EVENT, handleAlertsUpdated);
  }, []);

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

  async function handleMarkRead(id: string) {
    const previous = alerts;
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    const res = await markOwnAlertReadAction(id);
    if (!res.ok) {
      setAlerts(previous);
      return;
    }
    window.dispatchEvent(
      new CustomEvent(ALERTS_UPDATED_EVENT, { detail: { readId: id } })
    );
    router.refresh();
  }

  async function handleMarkAllRead() {
    if (alerts.length === 0 || busy) return;
    const previous = alerts;
    setBusy(true);
    setAlerts([]);
    const res = await markAllOwnAlertsReadAction();
    setBusy(false);
    if (!res.ok) {
      setAlerts(previous);
      return;
    }
    window.dispatchEvent(
      new CustomEvent(ALERTS_UPDATED_EVENT, { detail: { readAll: true } })
    );
    router.refresh();
  }

  const title =
    role === "STUDENT" ? "Messages from your Mentor" : "Unread Alerts";

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Unread alerts (${alerts.length})`}
        aria-expanded={open}
        className="relative rounded-full border-white/10 bg-[#131318] hover:bg-white/10 text-white/85"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {alerts.length > 0 && (
          <span
            className={`absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-[#09090B] ${
              role === "STUDENT" ? "bg-[#ECF59B]" : "bg-[#FF6B6B]"
            }`}
          >
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </Button>

      {open && (
        <div
          role="region"
          aria-label="Recent alerts"
          className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/15 bg-[#14141B] p-2.5 shadow-2xl z-50 text-[#F8F8FA]"
        >
          <div className="px-2 py-1.5 text-xs font-semibold border-b border-white/10 flex items-center justify-between gap-2">
            <span>
              {title}{" "}
              <span className="text-white/55 font-normal">
                ({alerts.length})
              </span>
            </span>
            {alerts.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={busy}
                className="text-[11px] font-semibold text-[#ECF59B] hover:underline disabled:opacity-50"
              >
                Mark all as read
              </button>
            )}
          </div>
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-xs text-white/55">
              {role === "STUDENT"
                ? "You're all caught up! No new messages."
                : "No unread alerts."}
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-white/10">
              {alerts.map((a) => {
                const href = getAlertHref(role, a);
                return (
                  <li
                    key={a.id}
                    className="flex items-start justify-between gap-2 px-2 py-2"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                      {href ? (
                        <Link
                          href={href}
                          onClick={() => setOpen(false)}
                          className="block rounded hover:underline"
                        >
                          {a.studentName && (
                            <p className="font-medium text-foreground">
                              {a.studentName}
                            </p>
                          )}
                          <p className="text-muted-foreground line-clamp-2">
                            {a.message}
                          </p>
                        </Link>
                      ) : (
                        <>
                          {a.studentName && role !== "STUDENT" && (
                            <p className="font-medium text-foreground">
                              {a.studentName}
                            </p>
                          )}
                          <p className="text-foreground line-clamp-3">
                            {a.message}
                          </p>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleMarkRead(a.id)}
                      className="shrink-0 text-[11px] text-muted-foreground hover:text-foreground underline"
                      aria-label="Mark as read"
                    >
                      Mark read
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
