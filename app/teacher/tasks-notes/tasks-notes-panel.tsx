"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  Plus,
} from "lucide-react";
import type { NoteVisibility, TaskStatus } from "@prisma/client";
import type {
  StudentPickerItem,
  SubjectPickerItem,
  TeacherNoteItem,
  TeacherTaskItem,
} from "@/lib/teacher/queries";
import {
  createFacultyNoteAction,
  createStudentTaskAction,
} from "@/app/teacher/actions";
import { Badge } from "@/components/ui/badge";

const TASK_STATUS_CLASS: Record<TaskStatus, string> = {
  PENDING: "border-[#ECF59B]/35 bg-[#ECF59B]/10 text-[#ECF59B]",
  IN_PROGRESS: "border-[#C4E1F9]/35 bg-[#C4E1F9]/10 text-[#C4E1F9]",
  COMPLETED: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
};

const VISIBILITY_BADGE: Record<NoteVisibility, string> = {
  FACULTY_ONLY: "border-white/20 bg-white/5 text-white/75",
  MENTOR_AND_HOD: "border-[#C8B6FF]/40 bg-[#C8B6FF]/10 text-[#C8B6FF]",
  SHARED_WITH_STUDENT: "border-[#86EFAC]/40 bg-[#86EFAC]/10 text-[#86EFAC]",
};

interface TasksNotesPanelProps {
  tasks: TeacherTaskItem[];
  notes: TeacherNoteItem[];
  students: StudentPickerItem[];
  subjects: SubjectPickerItem[];
}

export function TasksNotesPanel({
  tasks,
  notes,
  students,
  subjects,
}: TasksNotesPanelProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<"tasks" | "notes">("tasks");

  // Assign Task Form
  const [showTaskForm, setShowTaskForm] = React.useState(false);
  const [taskStudentId, setTaskStudentId] = React.useState(
    students[0]?.id ?? ""
  );
  const [taskSubjectId, setTaskSubjectId] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");
  const [taskBusy, setTaskBusy] = React.useState(false);
  const [taskError, setTaskError] = React.useState("");

  // Add Faculty Note Form
  const [showNoteForm, setShowNoteForm] = React.useState(false);
  const [noteStudentId, setNoteStudentId] = React.useState(
    students[0]?.id ?? ""
  );
  const [noteSubjectId, setNoteSubjectId] = React.useState("");
  const [noteVisibility, setNoteVisibility] =
    React.useState<NoteVisibility>("MENTOR_AND_HOD");
  const [noteTitle, setNoteTitle] = React.useState("");
  const [noteContent, setNoteContent] = React.useState("");
  const [noteBusy, setNoteBusy] = React.useState(false);
  const [noteError, setNoteError] = React.useState("");

  const [successMsg, setSuccessMsg] = React.useState("");

  async function handleAssignTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskStudentId) return;
    setTaskBusy(true);
    setTaskError("");
    setSuccessMsg("");

    const res = await createStudentTaskAction({
      studentId: taskStudentId,
      subjectId: taskSubjectId || undefined,
      title: taskTitle,
      description: taskDesc || undefined,
      dueDate: taskDueDate,
    });

    setTaskBusy(false);
    if (res.ok) {
      setTaskTitle("");
      setTaskDesc("");
      setTaskDueDate("");
      setShowTaskForm(false);
      setSuccessMsg("Task assigned and student notified.");
      router.refresh();
    } else {
      setTaskError(res.error);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteStudentId) return;
    setNoteBusy(true);
    setNoteError("");
    setSuccessMsg("");

    const res = await createFacultyNoteAction({
      studentId: noteStudentId,
      subjectId: noteSubjectId || undefined,
      visibility: noteVisibility,
      title: noteTitle,
      content: noteContent,
    });

    setNoteBusy(false);
    if (res.ok) {
      setNoteTitle("");
      setNoteContent("");
      setShowNoteForm(false);
      setSuccessMsg("Faculty note saved.");
      router.refresh();
    } else {
      setNoteError(res.error);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Tabs + Action Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111116] p-4">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Tasks and notes sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tasks"}
            onClick={() => {
              setActiveTab("tasks");
              setSuccessMsg("");
            }}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === "tasks"
                ? "border-[#ECF59B]/60 bg-[#ECF59B]/15 text-[#ECF59B]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            Assigned Tasks
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
              {tasks.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "notes"}
            onClick={() => {
              setActiveTab("notes");
              setSuccessMsg("");
            }}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === "notes"
                ? "border-[#86EFAC]/60 bg-[#86EFAC]/15 text-[#86EFAC]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Faculty Notes
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">
              {notes.length}
            </span>
          </button>
        </div>

        {activeTab === "tasks" ? (
          <button
            type="button"
            disabled={students.length === 0}
            onClick={() => {
              setShowTaskForm((v) => !v);
              setTaskError("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF59B] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Assign Task
          </button>
        ) : (
          <button
            type="button"
            disabled={students.length === 0}
            onClick={() => {
              setShowNoteForm((v) => !v);
              setNoteError("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#86EFAC] px-3.5 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#86EFAC]/90 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Faculty Note
          </button>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tasks Tab */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          {showTaskForm && (
            <form
              onSubmit={handleAssignTask}
              className="rounded-2xl border border-[#ECF59B]/35 bg-[#111116] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Assign Remediation or Coursework Task
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  className="text-xs text-white/50 hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Student
                  </label>
                  <select
                    value={taskStudentId}
                    onChange={(e) => setTaskStudentId(e.target.value)}
                    required
                    disabled={taskBusy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {s.regNo ? ` (${s.regNo})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Subject <span className="text-white/40">(Opt.)</span>
                  </label>
                  <select
                    value={taskSubjectId}
                    onChange={(e) => setTaskSubjectId(e.target.value)}
                    disabled={taskBusy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  >
                    <option value="">General</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} · {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    disabled={taskBusy}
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
                disabled={taskBusy}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />

              <textarea
                maxLength={1000}
                rows={2}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="Task instructions (optional)…"
                disabled={taskBusy}
                className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />

              {taskError && (
                <p role="alert" className="text-xs text-rose-300">
                  {taskError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  disabled={taskBusy}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={taskBusy}
                  className="rounded-lg bg-[#ECF59B] px-4 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
                >
                  {taskBusy ? "Assigning…" : "Save Task"}
                </button>
              </div>
            </form>
          )}

          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/12 bg-[#111116] px-6 py-12 text-center">
              <ClipboardList
                className="mx-auto mb-3 h-7 w-7 text-white/35"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-white">
                No Student Tasks Yet
              </p>
              <p className="mt-1 text-xs text-white/50">
                Use Assign Task to create actionable follow-ups for students in your scope.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {tasks.map((t) => (
                <li
                  key={t.id}
                  className="rounded-2xl border border-white/10 bg-[#111116] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-white">
                          {t.title}
                        </p>
                        {t.subjectCode && (
                          <Badge
                            variant="outline"
                            className="border-white/15 font-mono text-[10px] text-[#86EFAC]"
                          >
                            {t.subjectCode}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-white/55">
                        Student:{" "}
                        <Link
                          href={`/teacher/students/${t.studentId}`}
                          className="font-medium text-white hover:text-[#ECF59B]"
                        >
                          {t.studentName}
                        </Link>
                        {t.studentRegNo ? ` (${t.studentRegNo})` : ""} · Assigned by{" "}
                        {t.assignedByName} · Due {t.dueDate.slice(0, 10)}
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${TASK_STATUS_CLASS[t.status]}`}
                    >
                      {t.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  {t.description && (
                    <p className="text-xs leading-relaxed text-white/70">
                      {t.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Notes Tab */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          {showNoteForm && (
            <form
              onSubmit={handleAddNote}
              className="rounded-2xl border border-[#86EFAC]/35 bg-[#111116] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Add Faculty Observation Note
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNoteForm(false)}
                  className="text-xs text-white/50 hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Student
                  </label>
                  <select
                    value={noteStudentId}
                    onChange={(e) => setNoteStudentId(e.target.value)}
                    required
                    disabled={noteBusy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                        {s.regNo ? ` (${s.regNo})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Visibility
                  </label>
                  <select
                    value={noteVisibility}
                    onChange={(e) =>
                      setNoteVisibility(e.target.value as NoteVisibility)
                    }
                    disabled={noteBusy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  >
                    <option value="MENTOR_AND_HOD">
                      Mentor &amp; HOD (Flags Mentor)
                    </option>
                    <option value="FACULTY_ONLY">Faculty Only</option>
                    <option value="SHARED_WITH_STUDENT">
                      Shared with Student
                    </option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Subject <span className="text-white/40">(Opt.)</span>
                  </label>
                  <select
                    value={noteSubjectId}
                    onChange={(e) => setNoteSubjectId(e.target.value)}
                    disabled={noteBusy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  >
                    <option value="">General Note</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} · {sub.name}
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
                disabled={noteBusy}
                className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />

              <textarea
                required
                minLength={5}
                maxLength={1500}
                rows={3}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Observation or mentor coordination details…"
                disabled={noteBusy}
                className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
              />

              {noteError && (
                <p role="alert" className="text-xs text-rose-300">
                  {noteError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoteForm(false)}
                  disabled={noteBusy}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={noteBusy}
                  className="rounded-lg bg-[#86EFAC] px-4 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#86EFAC]/90 disabled:opacity-50"
                >
                  {noteBusy ? "Saving…" : "Save Note"}
                </button>
              </div>
            </form>
          )}

          {notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/12 bg-[#111116] px-6 py-12 text-center">
              <FileText
                className="mx-auto mb-3 h-7 w-7 text-white/35"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-white">
                No Faculty Notes Yet
              </p>
              <p className="mt-1 text-xs text-white/50">
                Record faculty-only observations, flag mentors/HODs, or share guidance with students.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {notes.map((n) => (
                <li
                  key={n.id}
                  className="rounded-2xl border border-white/10 bg-[#111116] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-white">
                          {n.title}
                        </p>
                        {n.subjectCode && (
                          <Badge
                            variant="outline"
                            className="border-white/15 font-mono text-[10px] text-[#86EFAC]"
                          >
                            {n.subjectCode}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-white/55">
                        Student:{" "}
                        <Link
                          href={`/teacher/students/${n.studentId}`}
                          className="font-medium text-white hover:text-[#ECF59B]"
                        >
                          {n.studentName}
                        </Link>
                        {n.studentRegNo ? ` (${n.studentRegNo})` : ""} · By{" "}
                        {n.authorName} · {n.createdAt.slice(0, 10)}
                      </p>
                    </div>

                    <Badge
                      variant="outline"
                      className={`text-[10px] font-medium ${VISIBILITY_BADGE[n.visibility]}`}
                    >
                      {n.visibility.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  <p className="text-xs leading-relaxed text-white/75">
                    {n.content}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
