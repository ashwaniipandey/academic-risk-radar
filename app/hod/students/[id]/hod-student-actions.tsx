"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
} from "lucide-react";
import type {
  DisciplineCategory,
  DisciplineSeverity,
  NoteVisibility,
} from "@prisma/client";
import {
  hodAddFacultyNoteAction,
  hodAssignTaskAction,
  hodCreateDisciplineRecordAction,
} from "@/app/hod/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type HodTab = "discipline" | "task" | "note";

export function HodStudentActions({
  studentId,
  studentName,
  subjects,
}: {
  studentId: string;
  studentName: string;
  subjects: Array<{
    subjectId: string;
    subjectCode: string;
    subjectName: string;
  }>;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<HodTab>("discipline");
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  // Discipline
  const [category, setCategory] = React.useState<DisciplineCategory>("UMC");
  const [severity, setSeverity] = React.useState<DisciplineSeverity>("HIGH");
  const [incidentDate, setIncidentDate] = React.useState(
    new Date().toISOString().slice(0, 10)
  );
  const [discTitle, setDiscTitle] = React.useState("");
  const [discDesc, setDiscDesc] = React.useState("");
  const [discAction, setDiscAction] = React.useState("");

  // Task
  const [taskSubjectId, setTaskSubjectId] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");

  // Note
  const [noteVisibility, setNoteVisibility] =
    React.useState<NoteVisibility>("MENTOR_AND_HOD");
  const [noteSubjectId, setNoteSubjectId] = React.useState("");
  const [noteTitle, setNoteTitle] = React.useState("");
  const [noteContent, setNoteContent] = React.useState("");

  function switchTab(next: HodTab) {
    setTab(next);
    setErrorMsg("");
    setSuccessMsg("");
  }

  async function handleDiscipline(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await hodCreateDisciplineRecordAction({
      studentId,
      category,
      severity,
      title: discTitle,
      description: discDesc,
      actionTaken: discAction || undefined,
      incidentDate: incidentDate || undefined,
    });

    setBusy(false);
    if (res.ok) {
      setDiscTitle("");
      setDiscDesc("");
      setDiscAction("");
      setSuccessMsg(`Discipline case recorded for ${studentName}.`);
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  async function handleTask(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await hodAssignTaskAction({
      studentId,
      subjectId: taskSubjectId || undefined,
      title: taskTitle,
      description: taskDesc || undefined,
      dueDate: taskDueDate,
    });

    setBusy(false);
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      setSuccessMsg(`Task assigned to ${studentName}.`);
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  async function handleNote(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await hodAddFacultyNoteAction({
      studentId,
      subjectId: noteSubjectId || undefined,
      visibility: noteVisibility,
      title: noteTitle,
      content: noteContent,
    });

    setBusy(false);
    if (res.ok) {
      setNoteTitle("");
      setNoteContent("");
      setSuccessMsg("HOD note saved and recipient alerted.");
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <Card className="border-white/10 bg-[#111116]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-white">
          HOD Actions · {studentName}
        </CardTitle>
        <CardDescription className="text-white/55">
          Log department UMC/discipline cases, assign tasks, or send notes to Mentor / Student.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="HOD student actions"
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
                ? "border-[#ECF59B]/55 bg-[#ECF59B]/15 text-[#ECF59B]"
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
                ? "border-[#C8B6FF]/55 bg-[#C8B6FF]/15 text-[#C8B6FF]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Add Note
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

        {tab === "discipline" && (
          <form onSubmit={handleDiscipline} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as DisciplineCategory)
                  }
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="UMC">UMC</option>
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
                    setSeverity(e.target.value as DisciplineSeverity)
                  }
                  disabled={busy}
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
                  disabled={busy}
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
              placeholder="Case title…"
              disabled={busy}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={discDesc}
              onChange={(e) => setDiscDesc(e.target.value)}
              placeholder="Incident description…"
              disabled={busy}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              maxLength={500}
              value={discAction}
              onChange={(e) => setDiscAction(e.target.value)}
              placeholder="Action taken (optional)…"
              disabled={busy}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {busy ? "Logging…" : "Log Case"}
            </button>
          </form>
        )}

        {tab === "task" && (
          <form onSubmit={handleTask} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Subject (Optional)
                </label>
                <select
                  value={taskSubjectId}
                  onChange={(e) => setTaskSubjectId(e.target.value)}
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="">General</option>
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
                  disabled={busy}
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
              placeholder="Task title…"
              disabled={busy}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={2}
              maxLength={1000}
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              placeholder="Instructions…"
              disabled={busy}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {busy ? "Assigning…" : "Assign Task"}
            </button>
          </form>
        )}

        {tab === "note" && (
          <form onSubmit={handleNote} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Visibility
                </label>
                <select
                  value={noteVisibility}
                  onChange={(e) =>
                    setNoteVisibility(e.target.value as NoteVisibility)
                  }
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="MENTOR_AND_HOD">
                    Mentor &amp; HOD (Alerts Mentor)
                  </option>
                  <option value="FACULTY_ONLY">
                    Faculty Only (Alerts Mentor)
                  </option>
                  <option value="SHARED_WITH_STUDENT">
                    Shared with Student (Alerts Student)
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
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="">General</option>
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
              disabled={busy}
              className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />
            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="HOD note content…"
              disabled={busy}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save Note"}
            </button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
