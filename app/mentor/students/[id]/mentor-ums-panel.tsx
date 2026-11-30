"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  UserCog,
} from "lucide-react";
import type { NoteVisibility, ResidenceType } from "@prisma/client";
import {
  mentorAddFacultyNoteAction,
  mentorAssignTaskAction,
  mentorUpdateStudentProfileAction,
} from "@/app/mentor/students/[id]/mentor-ums-actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type MentorTab = "task" | "note" | "profile";

interface MentorUmsPanelProps {
  studentId: string;
  studentName: string;
  subjects: Array<{
    subjectId: string;
    subjectCode: string;
    subjectName: string;
  }>;
  initialProfile: {
    regNo: string | null;
    section: string | null;
    batch: string | null;
    currentSemester: string | null;
    cgpa: number | null;
    residenceType: ResidenceType;
    hostelName: string | null;
    roomNumber: string | null;
    phone: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
  } | null;
}

export function MentorUmsPanel({
  studentId,
  studentName,
  subjects,
  initialProfile,
}: MentorUmsPanelProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<MentorTab>("task");
  const [busy, setBusy] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  // Task state
  const [taskSubjectId, setTaskSubjectId] = React.useState("");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDesc, setTaskDesc] = React.useState("");

  // Note state
  const [noteVisibility, setNoteVisibility] =
    React.useState<NoteVisibility>("MENTOR_AND_HOD");
  const [noteSubjectId, setNoteSubjectId] = React.useState("");
  const [noteTitle, setNoteTitle] = React.useState("");
  const [noteContent, setNoteContent] = React.useState("");

  // Profile state
  const [regNo, setRegNo] = React.useState(initialProfile?.regNo ?? "");
  const [section, setSection] = React.useState(initialProfile?.section ?? "");
  const [batch, setBatch] = React.useState(initialProfile?.batch ?? "");
  const [currentSemester, setCurrentSemester] = React.useState(
    initialProfile?.currentSemester ?? ""
  );
  const [cgpa, setCgpa] = React.useState(
    initialProfile?.cgpa !== null && initialProfile?.cgpa !== undefined
      ? String(initialProfile.cgpa)
      : ""
  );
  const [residenceType, setResidenceType] = React.useState<ResidenceType>(
    initialProfile?.residenceType ?? "DAY_SCHOLAR"
  );
  const [hostelName, setHostelName] = React.useState(
    initialProfile?.hostelName ?? ""
  );
  const [roomNumber, setRoomNumber] = React.useState(
    initialProfile?.roomNumber ?? ""
  );
  const [phone, setPhone] = React.useState(initialProfile?.phone ?? "");
  const [guardianName, setGuardianName] = React.useState(
    initialProfile?.guardianName ?? ""
  );
  const [guardianPhone, setGuardianPhone] = React.useState(
    initialProfile?.guardianPhone ?? ""
  );

  function switchTab(next: MentorTab) {
    setTab(next);
    setErrorMsg("");
    setSuccessMsg("");
  }

  async function handleAssignTask(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await mentorAssignTaskAction({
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

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await mentorAddFacultyNoteAction({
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
      setSuccessMsg("Note recorded and relevant recipient notified.");
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await mentorUpdateStudentProfileAction({
      studentId,
      regNo,
      section,
      batch,
      currentSemester,
      cgpa,
      residenceType,
      hostelName,
      roomNumber,
      phone,
      guardianName,
      guardianPhone,
    });

    setBusy(false);
    if (res.ok) {
      setSuccessMsg(`A-to-Z profile saved for ${studentName}.`);
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <Card className="border-white/10 bg-[#111116]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-white">
          UMS Tasks, Notes &amp; Student Profile
        </CardTitle>
        <CardDescription className="text-white/55">
          Assign tasks, send cross-role notes, or maintain {studentName}&apos;s A-to-Z campus profile.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Mentor UMS tools"
        >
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
            Send Note (Faculty / HOD / Student)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "profile"}
            onClick={() => switchTab("profile")}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === "profile"
                ? "border-[#86EFAC]/55 bg-[#86EFAC]/15 text-[#86EFAC]"
                : "border-white/10 bg-[#0B0B10] text-white/70 hover:text-white"
            }`}
          >
            <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
            Edit A-to-Z Profile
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

        {tab === "task" && (
          <form onSubmit={handleAssignTask} className="space-y-3">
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
                  <option value="">General Mentoring Task</option>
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
              placeholder="Detailed instructions for the student…"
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
          <form onSubmit={handleAddNote} className="space-y-3">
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
                    Mentor &amp; HOD (Alerts Department HOD)
                  </option>
                  <option value="FACULTY_ONLY">Faculty Only</option>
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
              placeholder="Write observation or coordination message…"
              disabled={busy}
              className="w-full resize-none rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
            />

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {busy ? "Sending…" : "Save Note"}
            </button>
          </form>
        )}

        {tab === "profile" && (
          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Registration No
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder="12204891"
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Section
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder="K22CS"
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Batch
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  placeholder="2022-2026"
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Current Semester
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={currentSemester}
                  onChange={(e) => setCurrentSemester(e.target.value)}
                  placeholder="Sem 6"
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  CGPA (0–10)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step="0.01"
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  placeholder="7.85"
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 font-mono text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Residence Type
                </label>
                <select
                  value={residenceType}
                  onChange={(e) =>
                    setResidenceType(e.target.value as ResidenceType)
                  }
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                >
                  <option value="DAY_SCHOLAR">Day Scholar</option>
                  <option value="HOSTELLER">Hosteller</option>
                </select>
              </div>
            </div>

            {residenceType === "HOSTELLER" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Hostel Name
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={hostelName}
                    onChange={(e) => setHostelName(e.target.value)}
                    placeholder="BH-4"
                    disabled={busy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-white/70">
                    Room Number
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="312-B"
                    disabled={busy}
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Student Phone
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Guardian Name
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-white/70">
                  Guardian Phone
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  disabled={busy}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
            >
              {busy ? "Saving Profile…" : "Save A-to-Z Profile"}
            </button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
