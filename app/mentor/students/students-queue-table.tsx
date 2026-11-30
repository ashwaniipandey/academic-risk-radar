"use client";

import * as React from "react";
import Link from "next/link";
import type { RiskLevel } from "@prisma/client";
import { Loader2, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RiskBadge } from "@/components/risk-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { sendBulkReminderAction } from "@/app/mentor/interventions/actions";

export interface SerializableQueueRow {
  id: string;
  name: string;
  email: string;
  department: string | null;
  semester: string | null;
  score: number | null;
  level: RiskLevel | null;
  topReason: string;
  lastContact: string | null;
  noContact7Days: boolean;
  riskRising: boolean;
  followUpOverdue: boolean;
}

export function StudentsQueueTable({ rows }: { rows: SerializableQueueRow[] }) {
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 50) next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === rows.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(rows.slice(0, 50).map((r) => r.id)));
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSending(true);
    const res = await sendBulkReminderAction({
      studentIds: [...selected],
      message,
    });
    setSending(false);
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }
    setFeedback({
      ok: true,
      text: `Reminder sent to ${res.data.count} student(s).`,
    });
    setSelected(new Set());
    setMessage("");
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSend}
        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 p-3"
      >
        <span className="text-xs text-muted-foreground">
          {selected.size} selected (max 50)
        </span>
        <Input
          placeholder="Write a short reminder for selected students..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={300}
          className="flex-1 min-w-52 h-8 text-sm"
        />
        <Button
          type="submit"
          size="sm"
          disabled={sending || selected.size === 0 || !message.trim()}
        >
          {sending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Send Reminder
        </Button>
      </form>

      {feedback && (
        <p
          role="status"
          className={`text-xs ${
            feedback.ok
              ? "text-emerald-700 dark:text-emerald-300"
              : "text-destructive"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="rounded-md border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-8">
                <Checkbox
                  checked={rows.length > 0 && selected.size === rows.length}
                  onCheckedChange={toggleAll}
                  aria-label="Select all students"
                />
              </TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Semester</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Top Reason</TableHead>
              <TableHead>Last Contact</TableHead>
              <TableHead>Flags</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell>
                  <Checkbox
                    checked={selected.has(r.id)}
                    onCheckedChange={() => toggle(r.id)}
                    aria-label={`Select ${r.name}`}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <Link
                    href={`/mentor/students/${r.id}`}
                    className="hover:underline text-primary"
                  >
                    {r.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.department ?? "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.semester ?? "—"}
                </TableCell>
                <TableCell>
                  {r.level ? (
                    <div className="flex items-center gap-2">
                      <RiskBadge level={r.level} />
                      <span className="font-mono text-xs text-muted-foreground">
                        {r.score}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Unscored
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                  {r.topReason}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {r.lastContact ? r.lastContact.slice(0, 10) : "Never"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {r.noContact7Days && (
                      <Badge
                        variant="outline"
                        className="text-[11px] border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      >
                        No contact in 7 days
                      </Badge>
                    )}
                    {r.riskRising && (
                      <Badge
                        variant="outline"
                        className="text-[11px] border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                      >
                        Risk rising
                      </Badge>
                    )}
                    {r.followUpOverdue && (
                      <Badge
                        variant="outline"
                        className="text-[11px] border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                      >
                        Follow-up overdue
                      </Badge>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
