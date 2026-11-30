"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Calculator, CheckCircle2 } from "lucide-react";
import type { TeacherClassStudentRow } from "@/lib/teacher/queries";
import { recordAcademicUpdateAction } from "@/app/teacher/actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface RecordUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: TeacherClassStudentRow | null;
  subject: { subjectId: string; code: string; name: string } | null;
}

export function RecordUpdateDialog({
  open,
  onOpenChange,
  student,
  subject,
}: RecordUpdateDialogProps) {
  const router = useRouter();
  const defaultPeriod = new Date().toISOString().slice(0, 7);

  const [period, setPeriod] = React.useState(defaultPeriod);
  const [lecturesHeld, setLecturesHeld] = React.useState("20");
  const [lecturesAttended, setLecturesAttended] = React.useState("15");
  const [maxMarks, setMaxMarks] = React.useState("100");
  const [internalMarks, setInternalMarks] = React.useState("75");
  const [grade, setGrade] = React.useState("");
  const [assignmentsSubmitted, setAssignmentsSubmitted] = React.useState("3");
  const [assignmentsTotal, setAssignmentsTotal] = React.useState("4");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [savedMsg, setSavedMsg] = React.useState("");

  React.useEffect(() => {
    if (!open || !student) return;
    const rec = student.latestRecord;
    setPeriod(rec?.period ?? defaultPeriod);
    setLecturesHeld(String(rec?.lecturesHeld ?? 20));
    setLecturesAttended(String(rec?.lecturesAttended ?? 15));
    setMaxMarks(String(rec?.maxMarks ?? 100));
    setInternalMarks(String(rec?.internalMarks ?? 70));
    setGrade(rec?.grade ?? "");
    setAssignmentsSubmitted(String(rec?.assignmentsSubmitted ?? 0));
    setAssignmentsTotal(String(rec?.assignmentsTotal ?? 0));
    setErrorMsg("");
    setSavedMsg("");
  }, [open, student, defaultPeriod]);

  const heldNum = Number(lecturesHeld);
  const attendedNum = Number(lecturesAttended);
  const validPair =
    Number.isFinite(heldNum) &&
    Number.isFinite(attendedNum) &&
    heldNum > 0 &&
    attendedNum >= 0 &&
    attendedNum <= heldNum;
  const previewPct = validPair
    ? Math.round((attendedNum / heldNum) * 1000) / 10
    : null;

  const previewBandClass =
    previewPct === null
      ? "border-white/15 bg-white/5 text-white/60"
      : previewPct >= 75
        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
        : previewPct >= 50
          ? "border-amber-500/35 bg-amber-500/10 text-amber-300"
          : "border-rose-500/35 bg-rose-500/10 text-rose-300";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !subject) return;

    setSubmitting(true);
    setErrorMsg("");
    setSavedMsg("");

    const result = await recordAcademicUpdateAction({
      studentId: student.studentId,
      subjectId: subject.subjectId,
      period: period.trim(),
      lecturesHeld: Number(lecturesHeld),
      lecturesAttended: Number(lecturesAttended),
      maxMarks: Number(maxMarks),
      internalMarks: Number(internalMarks),
      grade: grade.trim() || undefined,
      assignmentsSubmitted: Number(assignmentsSubmitted),
      assignmentsTotal: Number(assignmentsTotal),
    });

    setSubmitting(false);

    if (result.ok) {
      setSavedMsg(`Saved (${result.attendancePct}% attendance). Risk updated.`);
      router.refresh();
      onOpenChange(false);
    } else {
      setErrorMsg(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base text-white">
            Update Attendance &amp; Marks
          </DialogTitle>
          <DialogDescription className="text-xs text-white/60">
            {student?.name} {student?.regNo ? `(${student.regNo})` : ""} ·{" "}
            {subject?.code} {subject?.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="upd-period"
                className="block text-xs font-medium text-white/75"
              >
                Period (YYYY-MM)
              </label>
              <input
                id="upd-period"
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                pattern="\d{4}-(0[1-9]|1[0-2])"
                placeholder="2026-11"
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-white/75">
                Live Attendance Preview
              </span>
              <div
                className={`flex h-[34px] items-center justify-between rounded-lg border px-3 font-mono text-xs font-semibold ${previewBandClass}`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                  {previewPct !== null ? `${previewPct.toFixed(1)}%` : "Invalid"}
                </span>
                {previewPct !== null && (
                  <span className="text-[10px] uppercase">
                    {previewPct >= 75
                      ? "Safe"
                      : previewPct >= 50
                        ? "Warning"
                        : "Critical"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="upd-held"
                className="block text-xs font-medium text-white/75"
              >
                Lectures Held
              </label>
              <input
                id="upd-held"
                type="number"
                min={1}
                step={1}
                value={lecturesHeld}
                onChange={(e) => setLecturesHeld(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="upd-attended"
                className="block text-xs font-medium text-white/75"
              >
                Lectures Attended
              </label>
              <input
                id="upd-attended"
                type="number"
                min={0}
                step={1}
                value={lecturesAttended}
                onChange={(e) => setLecturesAttended(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="upd-marks"
                className="block text-xs font-medium text-white/75"
              >
                Internal Marks
              </label>
              <input
                id="upd-marks"
                type="number"
                min={0}
                step="0.5"
                value={internalMarks}
                onChange={(e) => setInternalMarks(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="upd-max"
                className="block text-xs font-medium text-white/75"
              >
                Max Marks
              </label>
              <input
                id="upd-max"
                type="number"
                min={1}
                step="1"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="upd-grade"
                className="block text-xs font-medium text-white/75"
              >
                Grade <span className="text-white/40">(Opt.)</span>
              </label>
              <input
                id="upd-grade"
                type="text"
                maxLength={6}
                placeholder="A+"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs uppercase text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="upd-asub"
                className="block text-xs font-medium text-white/75"
              >
                Assignments Submitted
              </label>
              <input
                id="upd-asub"
                type="number"
                min={0}
                step={1}
                value={assignmentsSubmitted}
                onChange={(e) => setAssignmentsSubmitted(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="upd-atot"
                className="block text-xs font-medium text-white/75"
              >
                Total Assignments
              </label>
              <input
                id="upd-atot"
                type="number"
                min={0}
                step={1}
                value={assignmentsTotal}
                onChange={(e) => setAssignmentsTotal(e.target.value)}
                required
                disabled={submitting}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {errorMsg}
            </p>
          )}

          {savedMsg && (
            <p
              role="status"
              className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {savedMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white/75 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {submitting ? "Saving & Recalculating…" : "Save & Recalculate Risk"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
