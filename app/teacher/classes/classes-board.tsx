"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Edit3, Users } from "lucide-react";
import type {
  TeacherClassStudentRow,
  TeacherClassSubject,
} from "@/lib/teacher/queries";
import { RecordUpdateDialog } from "@/app/teacher/classes/record-update-dialog";
import { RiskBadge } from "@/components/risk-badge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ClassesBoardProps {
  assignedClasses: TeacherClassSubject[];
  departmentClasses: TeacherClassSubject[];
  initialSubjectId?: string;
}

export function ClassesBoard({
  assignedClasses,
  departmentClasses,
  initialSubjectId,
}: ClassesBoardProps) {
  const allSubjects = React.useMemo(
    () =>
      assignedClasses.length > 0 ? assignedClasses : departmentClasses,
    [assignedClasses, departmentClasses]
  );

  const [selectedSubjectId, setSelectedSubjectId] = React.useState<string>(
    () => {
      if (
        initialSubjectId &&
        allSubjects.some((s) => s.subjectId === initialSubjectId)
      ) {
        return initialSubjectId;
      }
      return allSubjects[0]?.subjectId ?? "";
    }
  );

  const [editingStudent, setEditingStudent] =
    React.useState<TeacherClassStudentRow | null>(null);

  const activeSubject = React.useMemo(
    () => allSubjects.find((s) => s.subjectId === selectedSubjectId) ?? allSubjects[0] ?? null,
    [allSubjects, selectedSubjectId]
  );

  if (allSubjects.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/12 bg-[#111116] px-6 py-12 text-center">
        <BookOpen className="mx-auto mb-3 h-7 w-7 text-white/35" aria-hidden="true" />
        <p className="text-sm font-semibold text-white">No Classes Available</p>
        <p className="mt-1 text-xs text-white/50">
          No subjects are currently mapped to your account or department. Ask an administrator to assign classes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {assignedClasses.length === 0 && departmentClasses.length > 0 && (
        <div className="rounded-xl border border-[#86EFAC]/25 bg-[#86EFAC]/5 px-4 py-3 text-xs text-[#86EFAC]">
          Showing Department Subjects because no subjects are explicitly assigned to your faculty profile yet.
        </div>
      )}

      {/* Subject Selector Cards */}
      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        role="tablist"
        aria-label="Class selector"
      >
        {allSubjects.map((subj) => {
          const isSelected = activeSubject?.subjectId === subj.subjectId;
          return (
            <button
              key={subj.subjectId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedSubjectId(subj.subjectId)}
              className={`rounded-xl border p-4 text-left transition-all focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/40 ${
                isSelected
                  ? "border-[#ECF59B]/60 bg-[#ECF59B]/10"
                  : "border-white/10 bg-[#111116] hover:border-white/25"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#86EFAC]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#86EFAC]">
                  {subj.code}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-white/60">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {subj.students.length}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-white">{subj.name}</p>
              <p className="mt-0.5 text-xs text-white/50">
                {[subj.department, subj.semester, subj.section]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </button>
          );
        })}
      </div>

      {/* Enrolled Students Table */}
      {activeSubject && (
        <div className="rounded-2xl border border-white/10 bg-[#111116] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                {activeSubject.code} · {activeSubject.name}
              </h2>
              <p className="text-xs text-white/55">
                {activeSubject.students.length} enrolled{" "}
                {activeSubject.students.length === 1 ? "student" : "students"} in scope
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-[#86EFAC]/35 bg-[#86EFAC]/10 text-xs text-[#86EFAC]"
            >
              {activeSubject.isAssigned ? "Assigned Class" : "Department Subject"}
            </Badge>
          </div>

          {activeSubject.students.length === 0 ? (
            <p className="py-8 text-center text-sm text-white/50">
              No enrolled students found for this subject in your scope.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead>Student</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Attendance</TableHead>
                    <TableHead>Marks / Grade</TableHead>
                    <TableHead>Assignments</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeSubject.students.map((st) => {
                    const rec = st.latestRecord;
                    const att = rec?.computedAttendance;
                    return (
                      <TableRow key={st.studentId} className="border-white/10">
                        <TableCell>
                          <Link
                            href={`/teacher/students/${st.studentId}`}
                            className="font-medium text-white hover:text-[#ECF59B]"
                          >
                            {st.name}
                          </Link>
                          <p className="text-xs text-white/50">
                            {st.regNo ?? st.email}
                            {st.section ? ` · Sec ${st.section}` : ""}
                          </p>
                        </TableCell>
                        <TableCell>
                          <RiskBadge level={st.riskLevel} />
                        </TableCell>
                        <TableCell>
                          {att ? (
                            <div>
                              <span
                                className={`font-mono text-xs font-semibold ${
                                  att.band === "SAFE"
                                    ? "text-emerald-300"
                                    : att.band === "WARNING"
                                      ? "text-amber-300"
                                      : "text-rose-300"
                                }`}
                              >
                                {att.attendancePct.toFixed(1)}%
                              </span>
                              {att.lecturesHeld !== null &&
                                att.lecturesAttended !== null && (
                                  <p className="font-mono text-[11px] text-white/50">
                                    {att.lecturesAttended}/{att.lecturesHeld} lec
                                  </p>
                                )}
                            </div>
                          ) : (
                            <span className="text-xs text-white/40">No record</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {rec ? (
                            <div>
                              <span className="text-white">
                                {rec.internalMarks}/{rec.maxMarks}
                              </span>
                              {rec.grade && (
                                <Badge
                                  variant="outline"
                                  className="ml-2 border-white/15 text-[10px] text-[#ECF59B]"
                                >
                                  {rec.grade}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-white/40">—</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-white/80">
                          {rec
                            ? `${rec.assignmentsSubmitted}/${rec.assignmentsTotal}`
                            : "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-white/55">
                          {rec?.period ?? "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <button
                            type="button"
                            onClick={() => setEditingStudent(st)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECF59B]/40 bg-[#ECF59B]/10 px-2.5 py-1.5 text-xs font-medium text-[#ECF59B] hover:bg-[#ECF59B]/20 transition-colors"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            Update Attendance &amp; Marks
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

      <RecordUpdateDialog
        open={Boolean(editingStudent)}
        onOpenChange={(open) => {
          if (!open) setEditingStudent(null);
        }}
        student={editingStudent}
        subject={
          activeSubject
            ? {
                subjectId: activeSubject.subjectId,
                code: activeSubject.code,
                name: activeSubject.name,
              }
            : null
        }
      />
    </div>
  );
}
