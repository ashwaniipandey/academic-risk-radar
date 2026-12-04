"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileCheck2, ShieldAlert } from "lucide-react";
import type { HodCondonationRow } from "@/lib/hod/queries";
import { reviewCondonation } from "@/app/hod/actions";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function statusBadge(row: HodCondonationRow) {
  if (row.condonationStatus === "APPROVED") {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/40 bg-emerald-500/15 font-mono text-[10px] text-emerald-300"
      >
        APPROVED
      </Badge>
    );
  }
  if (row.condonationStatus === "REJECTED") {
    return (
      <Badge
        variant="outline"
        className="border-rose-500/40 bg-rose-500/15 font-mono text-[10px] text-rose-300"
      >
        REJECTED
      </Badge>
    );
  }
  if (row.condonationStatus === "PENDING") {
    return (
      <Badge
        variant="outline"
        className="border-[#ECF59B]/45 bg-[#ECF59B]/15 font-mono text-[10px] text-[#ECF59B]"
      >
        PENDING
      </Badge>
    );
  }
  if (row.isDetainedCritical) {
    return (
      <Badge
        variant="outline"
        className="border-[#FF8C73]/45 bg-[#FF8C73]/15 font-mono text-[10px] text-[#FF8C73]"
      >
        DETAINED (&lt;65% / UMC)
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-amber-500/40 bg-amber-500/10 font-mono text-[10px] text-amber-300"
    >
      PENDING REVIEW
    </Badge>
  );
}

export function HodCondonationTable({
  rows,
}: {
  rows: HodCondonationRow[];
}) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<HodCondonationRow | null>(null);
  const [decision, setDecision] = React.useState<"APPROVE" | "REJECT">("APPROVE");
  const [remarks, setRemarks] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [toastMsg, setToastMsg] = React.useState("");

  function openModal(row: HodCondonationRow) {
    setSelected(row);
    setDecision(row.isDetainedCritical ? "REJECT" : "APPROVE");
    setRemarks(
      row.reviewRemarks ??
        (row.isDetainedCritical
          ? "Detention upheld due to critical shortfall / UMC."
          : "Approved based on submitted medical / duty slips.")
    );
    setErrorMsg("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setErrorMsg("");

    const res = await reviewCondonation({
      condonationId: selected.condonationId ?? undefined,
      studentId: selected.studentId,
      term: selected.term,
      decision,
      remarks,
    });

    setSubmitting(false);
    if (res.ok) {
      setSelected(null);
      setToastMsg(
        `Decision recorded (${decision === "APPROVE" ? "APPROVED" : "REJECTED"}) for ${selected.studentName}.`
      );
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <div className="space-y-4">
      {toastMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#ECF59B]/40 bg-[#ECF59B]/10 px-4 py-2.5 text-xs font-medium text-[#ECF59B]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/12 bg-[#0B0B10] px-6 py-12 text-center">
          <FileCheck2
            className="mx-auto mb-3 h-7 w-7 text-emerald-400/70"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-white">
            No Defaulters or Condonation Cases
          </p>
          <p className="mt-1 text-xs text-white/50">
            All department students currently meet the 75% attendance threshold with zero active UMC cases.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10 bg-white/[0.02]">
                <TableHead>Student Name &amp; Reg No</TableHead>
                <TableHead className="text-right">Overall Attendance %</TableHead>
                <TableHead className="text-center">Active UMC</TableHead>
                <TableHead>Condonation Status</TableHead>
                <TableHead>Reason / Remarks</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.studentId} className="border-white/10">
                  <TableCell>
                    <Link
                      href={`/hod/students/${row.studentId}`}
                      className="font-medium text-white hover:text-[#ECF59B]"
                    >
                      {row.studentName}
                    </Link>
                    <p className="font-mono text-[11px] text-white/50">
                      {row.regNo ?? row.studentEmail}
                      {row.section ? ` · Sec ${row.section}` : ""}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    <span
                      className={
                        row.overallAttendancePct < 65
                          ? "font-semibold text-[#FF8C73]"
                          : row.overallAttendancePct < 75
                            ? "font-semibold text-amber-300"
                            : "font-semibold text-emerald-300"
                      }
                    >
                      {row.overallAttendancePct.toFixed(1)}%
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {row.activeUmcCount > 0 ? (
                      <Badge
                        variant="outline"
                        className="inline-flex items-center gap-1 border-[#FF8C73]/45 bg-[#FF8C73]/15 font-mono text-[10px] text-[#FF8C73]"
                      >
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Yes ({row.activeUmcCount})
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-white/15 bg-white/[0.03] font-mono text-[10px] text-white/65"
                      >
                        No
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{statusBadge(row)}</TableCell>
                  <TableCell className="max-w-xs text-xs text-white/65">
                    {row.reason && (
                      <p className="truncate text-white/85">{row.reason}</p>
                    )}
                    {row.reviewRemarks && (
                      <p className="truncate text-white/50">
                        HOD: {row.reviewRemarks}
                      </p>
                    )}
                    {!row.reason && !row.reviewRemarks && (
                      <span className="text-white/35">No student note submitted</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={() => openModal(row)}
                      className="rounded-lg border border-[#ECF59B]/45 bg-[#ECF59B]/10 px-3 py-1.5 text-xs font-semibold text-[#ECF59B] hover:bg-[#ECF59B]/20 transition-colors"
                    >
                      Review &amp; Decide
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Review & Decide Dialog */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Exam Condonation Decision
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {selected?.studentName}{" "}
              {selected?.regNo ? `(${selected.regNo})` : ""} · Attendance:{" "}
              {selected?.overallAttendancePct.toFixed(1)}%
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {selected?.reason && (
              <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3 text-xs">
                <span className="block text-[10px] font-mono uppercase text-white/45">
                  Student Submitted Reason
                </span>
                <p className="mt-1 text-white/85">{selected.reason}</p>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-white/75">
                Decision
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={decision === "APPROVE"}
                  onClick={() => setDecision("APPROVE")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    decision === "APPROVE"
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-300"
                      : "border-white/15 bg-[#0B0B10] text-white/70 hover:text-white"
                  }`}
                >
                  APPROVE Condonation
                </button>
                <button
                  type="button"
                  aria-pressed={decision === "REJECT"}
                  onClick={() => setDecision("REJECT")}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    decision === "REJECT"
                      ? "border-[#FB7185] bg-[#4C0519]/90 text-[#FFE4E6]"
                      : "border-white/15 bg-[#0B0B10] text-white/70 hover:text-white"
                  }`}
                >
                  REJECT / Detain
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="condonation-remarks"
                className="block text-xs font-medium text-white/75"
              >
                Official Remarks
              </label>
              <textarea
                id="condonation-remarks"
                required
                minLength={3}
                maxLength={500}
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Approved based on submitted medical slips..."
                disabled={submitting}
                className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs text-rose-300">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelected(null)}
                disabled={submitting}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-white/75 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
              >
                {submitting ? "Saving…" : "Confirm Decision"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
