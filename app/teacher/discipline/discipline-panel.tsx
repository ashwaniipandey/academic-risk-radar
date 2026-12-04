"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  ShieldAlert,
} from "lucide-react";
import type {
  DisciplineCategory,
  DisciplineSeverity,
  DisciplineStatus,
} from "@prisma/client";
import type {
  StudentPickerItem,
  TeacherDisciplineItem,
} from "@/lib/teacher/queries";
import {
  createDisciplineRecordAction,
  updateDisciplineStatusAction,
} from "@/app/teacher/actions";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SEVERITY_BADGE: Record<DisciplineSeverity, string> = {
  LOW: "border-white/15 bg-white/5 text-white/75",
  MEDIUM: "border-[#FDE68A]/35 bg-[#FDE68A]/10 text-[#FDE68A]",
  HIGH: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  CRITICAL: "border-rose-500/45 bg-rose-500/15 text-rose-300",
};

const STATUS_BADGE: Record<DisciplineStatus, string> = {
  ACTIVE: "border-rose-500/35 bg-rose-500/10 text-rose-300",
  UNDER_REVIEW: "border-[#C4E1F9]/35 bg-[#C4E1F9]/10 text-[#C4E1F9]",
  RESOLVED: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
};

interface DisciplinePanelProps {
  records: TeacherDisciplineItem[];
  students: StudentPickerItem[];
}

export function DisciplinePanel({ records, students }: DisciplinePanelProps) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = React.useState<
    "ALL" | DisciplineCategory
  >("ALL");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | DisciplineStatus
  >("ALL");

  // Create Dialog State
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [studentId, setStudentId] = React.useState(students[0]?.id ?? "");
  const [category, setCategory] = React.useState<DisciplineCategory>("UMC");
  const [severity, setSeverity] = React.useState<DisciplineSeverity>("HIGH");
  const [incidentDate, setIncidentDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  );
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [actionTaken, setActionTaken] = React.useState("");
  const [referTo, setReferTo] = React.useState<"HOD" | "MENTOR" | "BOTH">("BOTH");
  const [creating, setCreating] = React.useState(false);
  const [createError, setCreateError] = React.useState("");

  const selectedStudent = React.useMemo(
    () => students.find((s) => s.id === studentId) ?? null,
    [students, studentId]
  );

  // Inline status editing state
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [nextStatus, setNextStatus] =
    React.useState<DisciplineStatus>("UNDER_REVIEW");
  const [nextActionTaken, setNextActionTaken] = React.useState("");
  const [updating, setUpdating] = React.useState(false);
  const [updateError, setUpdateError] = React.useState("");
  const [feedback, setFeedback] = React.useState("");

  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      if (categoryFilter !== "ALL" && r.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && r.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [records, categoryFilter, statusFilter]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId) return;
    setCreating(true);
    setCreateError("");

    const res = await createDisciplineRecordAction({
      studentId,
      category,
      severity,
      title,
      description,
      actionTaken: actionTaken || undefined,
      incidentDate: incidentDate || undefined,
      referTo,
    });

    setCreating(false);
    if (res.ok) {
      setTitle("");
      setDescription("");
      setActionTaken("");
      setDialogOpen(false);
      setFeedback("Case logged and Mentor/HOD notifications dispatched.");
      router.refresh();
    } else {
      setCreateError(res.error);
    }
  }

  function startEdit(rec: TeacherDisciplineItem) {
    setEditingId(rec.id);
    setNextStatus(rec.status === "ACTIVE" ? "UNDER_REVIEW" : "RESOLVED");
    setNextActionTaken(rec.actionTaken ?? "");
    setUpdateError("");
  }

  async function handleStatusSubmit(e: React.FormEvent, recordId: string) {
    e.preventDefault();
    setUpdating(true);
    setUpdateError("");

    const res = await updateDisciplineStatusAction({
      recordId,
      status: nextStatus,
      actionTaken: nextActionTaken,
    });

    setUpdating(false);
    if (res.ok) {
      setEditingId(null);
      setFeedback("Case status updated.");
      router.refresh();
    } else {
      setUpdateError(res.error);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111116] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label
              htmlFor="disc-cat-filter"
              className="block text-[11px] font-medium uppercase tracking-wider text-white/55"
            >
              Category
            </label>
            <select
              id="disc-cat-filter"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "ALL" | DisciplineCategory)
              }
              className="rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-1.5 text-xs text-white"
            >
              <option value="ALL">All Categories</option>
              <option value="UMC">UMC</option>
              <option value="DISCIPLINE">Discipline</option>
              <option value="ATTENDANCE_WARNING">Attendance Warning</option>
              <option value="MISCONDUCT">Misconduct</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="disc-status-filter"
              className="block text-[11px] font-medium uppercase tracking-wider text-white/55"
            >
              Status
            </label>
            <select
              id="disc-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | DisciplineStatus)
              }
              className="rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-1.5 text-xs text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={students.length === 0}
          onClick={() => {
            setCreateError("");
            setDialogOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF59B] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Log New Case
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Registry List */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/12 bg-[#111116] px-6 py-12 text-center">
          <ShieldAlert
            className="mx-auto mb-3 h-7 w-7 text-white/35"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-white">
            No UMC or Discipline Cases Found
          </p>
          <p className="mt-1 text-xs text-white/50">
            Cases logged for students in your classes or department will appear here.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filteredRecords.map((rec) => (
            <li
              key={rec.id}
              className="rounded-2xl border border-white/10 bg-[#111116] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/teacher/students/${rec.studentId}`}
                      className="text-sm font-semibold text-white hover:text-[#ECF59B]"
                    >
                      {rec.studentName}
                    </Link>
                    {rec.studentRegNo && (
                      <Badge
                        variant="outline"
                        className="border-white/15 font-mono text-[10px] text-white/75"
                      >
                        {rec.studentRegNo}
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className="border-white/15 bg-white/[0.03] text-[10px] text-white/80"
                    >
                      {rec.category.replace(/_/g, " ")}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`text-[10px] font-semibold ${SEVERITY_BADGE[rec.severity]}`}
                    >
                      {rec.severity}
                    </Badge>
                  </div>
                  <p className="text-xs text-white/50">
                    Incident {rec.incidentDate.slice(0, 10)} · Reported by{" "}
                    {rec.reportedByName} ({rec.reportedByRole})
                  </p>
                </div>

                <Badge
                  variant="outline"
                  className={`text-[11px] font-medium ${STATUS_BADGE[rec.status]}`}
                >
                  {rec.status.replace(/_/g, " ")}
                </Badge>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#0B0B10] p-4 space-y-1.5">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <AlertTriangle
                    className="h-3.5 w-3.5 text-amber-300"
                    aria-hidden="true"
                  />
                  {rec.title}
                </p>
                <p className="text-xs leading-relaxed text-white/75">
                  {rec.description}
                </p>
                {rec.actionTaken && (
                  <p className="border-l-2 border-[#ECF59B]/50 pl-2.5 text-xs text-white/65">
                    Action Taken: {rec.actionTaken}
                  </p>
                )}
              </div>

              {rec.canEdit && editingId !== rec.id && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => startEdit(rec)}
                    className="rounded-lg border border-[#ECF59B]/40 bg-[#ECF59B]/10 px-3 py-1.5 text-xs font-medium text-[#ECF59B] hover:bg-[#ECF59B]/20"
                  >
                    Update Status
                  </button>
                </div>
              )}

              {rec.canEdit && editingId === rec.id && (
                <form
                  onSubmit={(e) => handleStatusSubmit(e, rec.id)}
                  className="rounded-xl border border-[#ECF59B]/30 bg-[#09090B] p-4 space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-white/75">
                        New Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) =>
                          setNextStatus(e.target.value as DisciplineStatus)
                        }
                        disabled={updating}
                        className="w-full rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white"
                      >
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-white/75">
                        Action Taken / Resolution Note
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={nextActionTaken}
                        onChange={(e) => setNextActionTaken(e.target.value)}
                        placeholder="Update action taken…"
                        disabled={updating}
                        className="w-full rounded-lg border border-white/15 bg-[#111116] px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>
                  {updateError && (
                    <p role="alert" className="text-xs text-rose-300">
                      {updateError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      disabled={updating}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updating}
                      className="rounded-lg bg-[#ECF59B] px-3.5 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
                    >
                      {updating ? "Saving…" : "Save Status"}
                    </button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Log New Case Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Log UMC / Discipline Case
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              Mentors are notified automatically. UMC, High, and Critical cases also notify your Department HOD.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label
                htmlFor="new-case-student"
                className="block text-xs font-medium text-white/75"
              >
                Student
              </label>
              <select
                id="new-case-student"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                disabled={creating}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.regNo ? ` (${s.regNo})` : ""}
                    {s.section ? ` · Sec ${s.section}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Assigned Mentor Banner */}
            <div className="rounded-lg border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs">
              <span className="font-medium text-white/60">Assigned Mentor: </span>
              {selectedStudent?.mentorName ? (
                <span className="font-semibold text-[#86EFAC]">
                  {selectedStudent.mentorName}
                  {selectedStudent.mentorEmail
                    ? ` (${selectedStudent.mentorEmail})`
                    : ""}
                </span>
              ) : (
                <span className="text-amber-300">No Mentor Assigned</span>
              )}
            </div>

            {/* Refer Case To */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-white/75">
                Refer Case To
              </span>
              <div
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                role="radiogroup"
                aria-label="Refer case to"
              >
                {(
                  [
                    { value: "HOD", label: "Refer to HOD" },
                    { value: "MENTOR", label: "Refer to Assigned Mentor" },
                    { value: "BOTH", label: "Both HOD and Mentor" },
                  ] as const
                ).map((opt) => {
                  const active = referTo === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors ${
                        active
                          ? "border-[#ECF59B]/60 bg-[#ECF59B]/12 text-[#ECF59B]"
                          : "border-white/12 bg-[#0B0B10] text-white/70 hover:border-white/25"
                      }`}
                    >
                      <input
                        type="radio"
                        name="discipline-refer-to"
                        value={opt.value}
                        checked={active}
                        onChange={() => setReferTo(opt.value)}
                        disabled={creating}
                        className="accent-[#ECF59B]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/75">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as DisciplineCategory)
                  }
                  disabled={creating}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="UMC">UMC</option>
                  <option value="DISCIPLINE">Discipline</option>
                  <option value="ATTENDANCE_WARNING">Attendance Warning</option>
                  <option value="MISCONDUCT">Misconduct</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/75">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as DisciplineSeverity)
                  }
                  disabled={creating}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/75">
                  Incident Date
                </label>
                <input
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  disabled={creating}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-white/75">
                Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Concise summary of the incident…"
                disabled={creating}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-white/75">
                Description
              </label>
              <textarea
                required
                minLength={5}
                maxLength={1500}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Factual details of what occurred…"
                disabled={creating}
                className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-white/75">
                Immediate Action Taken <span className="text-white/40">(Optional)</span>
              </label>
              <input
                type="text"
                maxLength={500}
                value={actionTaken}
                onChange={(e) => setActionTaken(e.target.value)}
                placeholder="e.g. Exam script confiscated, statement recorded"
                disabled={creating}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />
            </div>

            {createError && (
              <p role="alert" className="text-xs text-rose-300">
                {createError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                disabled={creating}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-white/75 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
              >
                {creating ? "Submitting…" : "Log Case"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
