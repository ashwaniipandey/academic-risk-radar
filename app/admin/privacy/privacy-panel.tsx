"use client";

import * as React from "react";
import type { RetentionSettings } from "@/lib/admin/privacy";
import {
  decideDeletionRequestAction,
  runRetentionCleanupAction,
  saveRetentionSettingsAction,
} from "@/app/admin/privacy/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface DeletionRequestRow {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  requestedAt: string;
  status: string;
  note: string | null;
}

export interface StudentSelectOption {
  id: string;
  name: string;
  email: string;
}

export function PrivacyPanel({
  requests,
  students,
  initialRetention,
}: {
  requests: DeletionRequestRow[];
  students: StudentSelectOption[];
  initialRetention: RetentionSettings;
}) {
  const [selectedStudentId, setSelectedStudentId] = React.useState(
    students[0]?.id ?? ""
  );
  const [auditMonths, setAuditMonths] = React.useState(
    initialRetention.auditLogMonths
  );
  const [emailMonths, setEmailMonths] = React.useState(
    initialRetention.emailLogMonths
  );
  const [recordMonths, setRecordMonths] = React.useState(
    initialRetention.academicRecordMonths
  );
  const [pending, setPending] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [dryRunResult, setDryRunResult] = React.useState<{
    auditLogsCount: number;
    emailLogsCount: number;
    academicRecordsCount: number;
  } | null>(null);

  async function handleDecide(
    requestId: string,
    decision: "APPROVED" | "REJECTED"
  ) {
    setPending(true);
    setMsg(null);
    const res = await decideDeletionRequestAction({ requestId, decision });
    setPending(false);
    setMsg(
      res.ok
        ? `Request ${decision === "APPROVED" ? "approved & anonymised" : "rejected"}.`
        : res.error
    );
  }

  async function handleSaveRetention(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setMsg(null);
    const res = await saveRetentionSettingsAction({
      auditLogMonths: auditMonths,
      emailLogMonths: emailMonths,
      academicRecordMonths: recordMonths,
    });
    setPending(false);
    setMsg(res.ok ? "Retention settings saved." : res.error);
  }

  async function handleDryRun() {
    setPending(true);
    setMsg(null);
    const res = await runRetentionCleanupAction(true);
    setPending(false);
    setDryRunResult({
      auditLogsCount: res.auditLogsCount,
      emailLogsCount: res.emailLogsCount,
      academicRecordsCount: res.academicRecordsCount,
    });
  }

  async function handleExecuteCleanup() {
    setPending(true);
    setMsg(null);
    const res = await runRetentionCleanupAction(false);
    setPending(false);
    setDryRunResult(null);
    setMsg(
      `Cleanup complete: ${res.auditLogsCount} audit logs, ${res.emailLogsCount} email logs, ${res.academicRecordsCount} academic records deleted.`
    );
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div
          role="status"
          className="rounded-md border border-border bg-card p-3 text-xs text-foreground"
        >
          {msg}
        </div>
      )}

      {/* Deletion requests */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Student Deletion Requests</CardTitle>
          <CardDescription>
            Approving anonymises the student&apos;s name/email, deactivates their account, and deletes private &amp; shared notes while preserving aggregate risk and outcome counts.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {requests.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No deletion requests submitted yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Note</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm">
                      <span className="block font-medium">{r.studentName}</span>
                      <span className="text-xs text-muted-foreground">
                        {r.studentEmail}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.requestedAt.slice(0, 10)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{r.status}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.note ?? "—"}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {r.status === "PENDING" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={pending}
                            onClick={() => handleDecide(r.id, "APPROVED")}
                          >
                            Approve &amp; Anonymise
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => handleDecide(r.id, "REJECTED")}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Single student export */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Single-Student JSON Export</CardTitle>
          <CardDescription>
            Download any student&apos;s data as JSON (logged in AuditLog).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="w-full sm:w-80 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>
          {selectedStudentId && (
            <a
              href={`/api/admin/privacy/export?studentId=${encodeURIComponent(
                selectedStudentId
              )}`}
              className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Export JSON
            </a>
          )}
        </CardContent>
      </Card>

      {/* Retention settings & cleanup */}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Data Retention &amp; Cleanup</CardTitle>
          <CardDescription>
            Configure how many months to retain logs and old academic records, then preview with a dry run before deleting.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSaveRetention} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">AuditLog (months)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={auditMonths}
                  onChange={(e) => setAuditMonths(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">EmailLog (months)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={emailMonths}
                  onChange={(e) => setEmailMonths(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">
                  AcademicRecord (months)
                </span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={recordMonths}
                  onChange={(e) => setRecordMonths(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                Save retention settings
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={handleDryRun}
              >
                Run retention cleanup (dry run)
              </Button>
            </div>
          </form>

          {dryRunResult && (
            <div className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 p-3 flex items-center justify-between gap-3 flex-wrap text-xs">
              <span>
                Dry run: <strong>{dryRunResult.auditLogsCount}</strong> audit logs,{" "}
                <strong>{dryRunResult.emailLogsCount}</strong> email logs,{" "}
                <strong>{dryRunResult.academicRecordsCount}</strong> academic records eligible for deletion.
              </span>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={handleExecuteCleanup}
              >
                Confirm &amp; Delete
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
