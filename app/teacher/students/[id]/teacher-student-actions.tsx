"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
} from "lucide-react";
import {
  createDisciplineRecordAction,
  createFacultyNoteAction,
  createStudentTaskAction,
} from "@/app/teacher/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ActiveTab = "discipline" | "task" | "note";

interface EnrolledSubjectOption {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
}

interface TeacherStudentActionsProps {
  studentId: string;
  studentName: string;
  mentor?: { name: string; email: string } | null;
  subjects: EnrolledSubjectOption[];
}

export function TeacherStudentActions({
  studentId,
  studentName,
  mentor = null,
  subjects,
}: TeacherStudentActionsProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<ActiveTab>("discipline");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  // Discipline form state
  const [category, setCategory] = React.useState<
    "UMC" | "DISCIPLINE" | "ATTENDANCE_WARNING" | "MISCONDUCT"
  >("UMC");
  const [severity, setSeverity] = React.useState<
    "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  >("HIGH");
  const [discTitle, setDiscTitle] = React.useState("");
  const [discDesc, setDiscDesc] = React.useState("");
  const [discAction, setDiscAction] = React.useState("");
  const [referTo, setReferTo] = React.useState<"HOD" | "MENTOR" | "BOTH">("BOTH");
  const [incidentDate, setIncidentDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  );

  // Task form state
  const [taskSubjectId, setTaskSubjectId] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");

  // Note form state
  const [noteSubjectId, setNoteSubjectId] = React.useState("");
  const [noteVisibility, setNoteVisibility] = React.useState<
    "MENTOR_AND_HOD" | "FACULTY_ONLY" | "SHARED_WITH_STUDENT"
  >("MENTOR_AND_HOD");
  const [noteTitle, setNoteTitle] = React.useState("");
  const [noteContent, setNoteContent] = React.useState("");

  function switchTab(next: ActiveTab) {
    setTab(next);
    setErrorMsg("");
    setSuccessMsg("");
  }

  async function handleDisciplineSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await createDisciplineRecordAction({
      studentId,
      category,
      severity,
      title: discTitle,
      description: discDesc,
      actionTaken: discAction || undefined,
      incidentDate: incidentDate || undefined,
      referTo,
    });

    setSubmitting(false);
    if (res.ok) {
      setDiscTitle("");
      setDiscDesc("");
      setDiscAction("");
      setSuccessMsg(
        `Discipline record logged for ${studentName}. Relevant Mentor/HOD alerts have been sent.`
      );
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  async function handleTaskSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await createStudentTaskAction({
      studentId,
      subjectId: taskSubjectId || undefined,
      title: taskTitle,
      description: taskDesc || undefined,
      dueDate: taskDueDate,
    });

    setSubmitting(false);
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      setSuccessMsg(`Task assigned to ${studentName} with alert notification.`);
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  async function handleNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await createFacultyNoteAction({
      studentId,
      subjectId: noteSubjectId || undefined,
      visibility: noteVisibility,
      title: noteTitle,
      content: noteContent,
    });

    setSubmitting(false);
    if (res.ok) {
      setNoteTitle("");
      setNoteContent("");
      setSuccessMsg(
        noteVisibility === "MENTOR_AND_HOD"
          ? `Faculty note saved and flagged to ${studentName}'s Mentor.`
          : `Faculty note saved for ${studentName}.`
      );
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <Card className="border-white/10 bg-[#111116]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-white">
          Quick Faculty Actions · {studentName}
        </CardTitle>
        <CardDescription className="text-white/55">
          Log UMC/discipline cases, assign remediation tasks, or flag the Mentor/HOD directly from this profile.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Segmented Action Tabs */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Faculty student actions"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "discipline"}
            onClick={() => switchTab("discipline")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "discipline"
                ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Log UMC / Discipline
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "task"}
            onClick={() => switchTab("task")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "task"
                ? "border-[#ECF59B]/50 bg-[#ECF59B]/15 text-[#ECF59B]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Assign Task
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "note"}
            onClick={() => switchTab("note")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "note"
                ? "border-[#86EFAC]/50 bg-[#86EFAC]/15 text-[#86EFAC]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Add Faculty Note / Flag Mentor
          </button>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
          >
            {errorMsg}
          </p>
        )}

        {successMsg && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {successMsg}
          </p>
        )}

        {/* Tab 1: Discipline */}
        {tab === "discipline" && (
          <form onSubmit={handleDisciplineSubmit} className="space-y-3">
            <div className="rounded-lg border border-white/10 bg-[#0B0B10] px-3 py-2 text-xs">
              <span className="font-medium text-white/60">Assigned Mentor: </span>
              {mentor ? (
                <span className="font-semibold text-[#86EFAC]">
                  {mentor.name} ({mentor.email})
                </span>
              ) : (
                <span className="text-amber-300">No Mentor Assigned</span>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-white/70">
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
                        name="student-action-refer-to"
                        value={opt.value}
                        checked={active}
                        onChange={() => setReferTo(opt.value)}
                        disabled={submitting}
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
                <label className="block text-xs font-medium text-white/70">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as
                        | "UMC"
                        | "DISCIPLINE"
                        | "ATTENDANCE_WARNING"
                        | "MISCONDUCT"
                    )
                  }
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="UMC">UMC (Unfair Means)</option>
                  <option value="DISCIPLINE">Discipline</option>
                  <option value="ATTENDANCE_WARNING">Attendance Warning</option>
                  <option value="MISCONDUCT">Misconduct</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(e) =>
                    setSeverity(
                      e.target.value as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
                    )
                  }
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Incident Date
                </label>
                <input
                  type="date"
                  value={incidentDate}
                  onChange={(e) => setIncidentDate(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={discTitle}
              onChange={(e) => setDiscTitle(e.target.value)}
              placeholder="Case title (e.g. Exam Hall Chits Detected during MTE)…"
              disabled={submitting}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={discDesc}
              onChange={(e) => setDiscDesc(e.target.value)}
              placeholder="Detailed incident observations…"
              disabled={submitting}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <input
              type="text"
              maxLength={500}
              value={discAction}
              onChange={(e) => setDiscAction(e.target.value)}
              placeholder="Immediate action taken (optional)…"
              disabled={submitting}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {submitting ? "Logging Case…" : "Submit UMC / Discipline Record"}
            </button>
          </form>
        )}

        {/* Tab 2: Task */}
        {tab === "task" && (
          <form onSubmit={handleTaskSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Subject (Optional)
                </label>
                <select
                  value={taskSubjectId}
                  onChange={(e) => setTaskSubjectId(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="">General / No specific subject</option>
                  {subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectCode} · {s.subjectName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Due Date <span className="text-rose-400">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Task title (e.g. Submit Remedial Lab Assignment 3)…"
              disabled={submitting}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <textarea
              maxLength={1000}
              rows={2}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Instructions for student (optional)…"
              disabled={submitting}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {submitting ? "Assigning…" : "Assign Task to Student"}
            </button>
          </form>
        )}

        {/* Tab 3: Faculty Note */}
        {tab === "note" && (
          <form onSubmit={handleNoteSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Visibility &amp; Notification
                </label>
                <select
                  value={noteVisibility}
                  onChange={(e) =>
                    setNoteVisibility(
                      e.target.value as
                        | "MENTOR_AND_HOD"
                        | "FACULTY_ONLY"
                        | "SHARED_WITH_STUDENT"
                    )
                  }
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="MENTOR_AND_HOD">
                    Mentor &amp; HOD (Flags Mentor)
                  </option>
                  <option value="FACULTY_ONLY">Faculty Only</option>
                  <option value="SHARED_WITH_STUDENT">
                    Shared with Student (Notifies Student)
                  </option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Subject (Optional)
                </label>
                <select
                  value={noteSubjectId}
                  onChange={(e) => setNoteSubjectId(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="">General Note</option>
                  {subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectCode} · {s.subjectName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title…"
              disabled={submitting}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write observation or escalation context…"
              disabled={submitting}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white placeholder:text-white/35"
            />

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {submitting ? "Saving Note…" : "Save Faculty Note"}
            </button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
