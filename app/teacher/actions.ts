"use server";

import { revalidatePath } from "next/cache";
import {
  assertCanViewStudent,
  PermissionError,
  requireRole,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { recalculateStudent } from "@/lib/risk/service";
import {
  createDisciplineRecordSchema,
  createFacultyNoteSchema,
  createStudentTaskSchema,
  recordAcademicUpdateSchema,
  updateDisciplineStatusSchema,
  type CreateDisciplineRecordInput,
  type CreateFacultyNoteInput,
  type CreateStudentTaskInput,
  type RecordAcademicUpdateInput,
  type UpdateDisciplineStatusInput,
} from "@/lib/teacher/validation";
import {
  reviewExemptionSchema,
  type ReviewExemptionInput,
} from "@/lib/exemptions";

function revalidateStudentFacingPaths(studentId: string) {
  revalidatePath("/teacher");
  revalidatePath("/teacher/classes");
  revalidatePath("/teacher/students");
  revalidatePath(`/teacher/students/${studentId}`);
  revalidatePath("/teacher/discipline");
  revalidatePath("/teacher/tasks-notes");
  revalidatePath("/student");
  revalidatePath("/student/subjects");
  revalidatePath("/mentor");
  revalidatePath("/hod");
}

export async function recordAcademicUpdateAction(
  input: RecordAcademicUpdateInput
): Promise<{ ok: true; attendancePct: number } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = recordAcademicUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid academic record input.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const attendancePct =
    Math.round((data.lecturesAttended / data.lecturesHeld) * 1000) / 10;

  const [existingRecord, studentRow] = await Promise.all([
    prisma.academicRecord.findUnique({
      where: {
        studentId_subjectId_period: {
          studentId: data.studentId,
          subjectId: data.subjectId,
          period: data.period,
        },
      },
      select: { id: true, source: true },
    }),
    prisma.user.findUnique({
      where: { id: data.studentId },
      select: { source: true },
    }),
  ]);

  const source = existingRecord?.source ?? studentRow?.source ?? "DEMO";
  const grade = data.grade?.trim() ? data.grade.trim().toUpperCase() : null;

  const upserted = await prisma.academicRecord.upsert({
    where: {
      studentId_subjectId_period: {
        studentId: data.studentId,
        subjectId: data.subjectId,
        period: data.period,
      },
    },
    update: {
      lecturesHeld: data.lecturesHeld,
      lecturesAttended: data.lecturesAttended,
      attendancePct,
      internalMarks: data.internalMarks,
      maxMarks: data.maxMarks,
      grade,
      assignmentsSubmitted: data.assignmentsSubmitted,
      assignmentsTotal: data.assignmentsTotal,
    },
    create: {
      studentId: data.studentId,
      subjectId: data.subjectId,
      period: data.period,
      lecturesHeld: data.lecturesHeld,
      lecturesAttended: data.lecturesAttended,
      attendancePct,
      internalMarks: data.internalMarks,
      maxMarks: data.maxMarks,
      grade,
      assignmentsSubmitted: data.assignmentsSubmitted,
      assignmentsTotal: data.assignmentsTotal,
      source,
    },
    select: { id: true },
  });

  await logAudit({
    actorId: user.id,
    action: "TEACHER_ACADEMIC_RECORD_UPDATED",
    entity: "AcademicRecord",
    entityId: upserted.id,
    metadata: {
      studentId: data.studentId,
      subjectId: data.subjectId,
      period: data.period,
      lecturesHeld: data.lecturesHeld,
      lecturesAttended: data.lecturesAttended,
      attendancePct,
      internalMarks: data.internalMarks,
      maxMarks: data.maxMarks,
      grade,
    },
  });

  await recalculateStudent(data.studentId);
  revalidateStudentFacingPaths(data.studentId);

  return { ok: true, attendancePct };
}

export async function createDisciplineRecordAction(
  input: CreateDisciplineRecordInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = createDisciplineRecordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid discipline record.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const student = await prisma.user.findUnique({
    where: { id: data.studentId },
    select: { id: true, name: true, mentorId: true, department: true },
  });

  if (!student) {
    return { ok: false, error: "Student not found." };
  }

  const incidentDate =
    data.incidentDate && data.incidentDate.trim()
      ? new Date(data.incidentDate.trim())
      : new Date();

  const referTo = data.referTo ?? "BOTH";
  const referLabel =
    referTo === "HOD"
      ? "HOD"
      : referTo === "MENTOR"
        ? "Assigned Mentor"
        : "Both HOD & Mentor";
  const trimmedAction = data.actionTaken?.trim();
  const storedActionTaken = trimmedAction
    ? `${trimmedAction} [Referred to: ${referLabel}]`
    : `[Referred to: ${referLabel}]`;

  const created = await prisma.disciplineRecord.create({
    data: {
      studentId: data.studentId,
      reportedById: user.id,
      category: data.category,
      severity: data.severity,
      title: data.title,
      description: data.description,
      actionTaken: storedActionTaken,
      status: "ACTIVE",
      incidentDate,
    },
    select: { id: true },
  });

  await logAudit({
    actorId: user.id,
    action: "DISCIPLINE_RECORD_CREATED",
    entity: "DisciplineRecord",
    entityId: created.id,
    metadata: {
      studentId: data.studentId,
      category: data.category,
      severity: data.severity,
      title: data.title,
      referTo,
    },
  });

  const alertRecipients = new Set<string>();
  const shouldNotifyMentor = referTo === "MENTOR" || referTo === "BOTH";
  const shouldNotifyHod = referTo === "HOD" || referTo === "BOTH";

  if (shouldNotifyMentor && student.mentorId) {
    alertRecipients.add(student.mentorId);
  }

  if (shouldNotifyHod && student.department) {
    const hods = await prisma.user.findMany({
      where: {
        role: "HOD",
        active: true,
        department: student.department,
      },
      select: { id: true },
    });
    for (const h of hods) {
      alertRecipients.add(h.id);
    }
  }

  const alertMessage = `${data.category.replace(/_/g, " ")} (${data.severity}) logged for ${student.name}: ${data.title}`;
  for (const recipientId of alertRecipients) {
    await prisma.alert.create({
      data: {
        userId: recipientId,
        studentId: data.studentId,
        message: alertMessage,
        read: false,
      },
    });
  }

  revalidateStudentFacingPaths(data.studentId);

  return { ok: true, id: created.id };
}

export async function updateDisciplineStatusAction(
  input: UpdateDisciplineStatusInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = updateDisciplineStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid status update.",
    };
  }

  const data = parsed.data;
  const existing = await prisma.disciplineRecord.findUnique({
    where: { id: data.recordId },
    select: { id: true, studentId: true, reportedById: true },
  });

  if (!existing) {
    return { ok: false, error: "Discipline record not found." };
  }

  await assertCanViewStudent(user, existing.studentId);

  if (existing.reportedById !== user.id) {
    throw new PermissionError(
      "You can only update discipline cases that you reported.",
      403
    );
  }

  await prisma.disciplineRecord.update({
    where: { id: existing.id },
    data: {
      status: data.status,
      ...(data.actionTaken !== undefined
        ? { actionTaken: data.actionTaken.trim() || null }
        : {}),
    },
  });

  await logAudit({
    actorId: user.id,
    action: "DISCIPLINE_RECORD_UPDATED",
    entity: "DisciplineRecord",
    entityId: existing.id,
    metadata: {
      studentId: existing.studentId,
      status: data.status,
    },
  });

  revalidateStudentFacingPaths(existing.studentId);

  return { ok: true };
}

export async function createStudentTaskAction(
  input: CreateStudentTaskInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = createStudentTaskSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid task input.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const created = await prisma.studentTask.create({
    data: {
      studentId: data.studentId,
      assignedById: user.id,
      subjectId: data.subjectId?.trim() || null,
      title: data.title,
      description: data.description?.trim() || null,
      dueDate: new Date(data.dueDate),
      status: "PENDING",
    },
    select: { id: true },
  });

  await prisma.alert.create({
    data: {
      userId: data.studentId,
      studentId: data.studentId,
      message: `New task assigned by ${user.name ?? "Faculty"}: ${data.title}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_TASK_CREATED",
    entity: "StudentTask",
    entityId: created.id,
    metadata: {
      studentId: data.studentId,
      subjectId: data.subjectId?.trim() || null,
      title: data.title,
      dueDate: data.dueDate,
    },
  });

  revalidateStudentFacingPaths(data.studentId);

  return { ok: true, id: created.id };
}

export async function createFacultyNoteAction(
  input: CreateFacultyNoteInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = createFacultyNoteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid faculty note input.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const student = await prisma.user.findUnique({
    where: { id: data.studentId },
    select: { id: true, name: true, mentorId: true },
  });

  if (!student) {
    return { ok: false, error: "Student not found." };
  }

  const created = await prisma.facultyNote.create({
    data: {
      studentId: data.studentId,
      authorId: user.id,
      subjectId: data.subjectId?.trim() || null,
      visibility: data.visibility,
      title: data.title,
      content: data.content,
    },
    select: { id: true },
  });

  await logAudit({
    actorId: user.id,
    action: "FACULTY_NOTE_CREATED",
    entity: "FacultyNote",
    entityId: created.id,
    metadata: {
      studentId: data.studentId,
      subjectId: data.subjectId?.trim() || null,
      visibility: data.visibility,
      title: data.title,
    },
  });

  const teacherLabel = user.name ?? "Faculty";
  if (data.visibility === "MENTOR_AND_HOD" && student.mentorId) {
    await prisma.alert.create({
      data: {
        userId: student.mentorId,
        studentId: data.studentId,
        message: `Faculty note from ${teacherLabel} regarding ${student.name}: ${data.title}`,
        read: false,
      },
    });
  } else if (data.visibility === "SHARED_WITH_STUDENT") {
    await prisma.alert.create({
      data: {
        userId: data.studentId,
        studentId: data.studentId,
        message: `New faculty note from ${teacherLabel}: ${data.title}`,
        read: false,
      },
    });
  }

  revalidateStudentFacingPaths(data.studentId);

  return { ok: true, id: created.id };
}

export async function reviewExemption(
  input: ReviewExemptionInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("TEACHER");

  const parsed = reviewExemptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid exemption review.",
    };
  }

  const data = parsed.data;
  const existing = await prisma.attendanceExemption.findUnique({
    where: { id: data.exemptionId },
    select: {
      id: true,
      studentId: true,
      subjectCode: true,
      missedLecturesCount: true,
      status: true,
    },
  });

  if (!existing) {
    return { ok: false, error: "Exemption request not found." };
  }

  await assertCanViewStudent(user, existing.studentId);

  const nextStatus = data.decision === "APPROVE" ? "APPROVED" : "REJECTED";

  const updated = await prisma.attendanceExemption.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      reviewedBy: user.id,
      reviewRemarks: data.remarks,
      reviewedAt: new Date(),
    },
    select: { id: true },
  });

  await prisma.alert.create({
    data: {
      userId: existing.studentId,
      studentId: existing.studentId,
      message: `Your ${existing.subjectCode} OD/Medical exemption (${existing.missedLecturesCount} lectures) was ${nextStatus} by Faculty (${user.name ?? "Teacher"}): ${data.remarks}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "ATTENDANCE_EXEMPTION_REVIEWED",
    entity: "AttendanceExemption",
    entityId: updated.id,
    metadata: {
      actorRole: "TEACHER",
      studentId: existing.studentId,
      subjectCode: existing.subjectCode,
      missedLecturesCount: existing.missedLecturesCount,
      fromStatus: existing.status,
      toStatus: nextStatus,
      remarks: data.remarks,
    },
  });

  revalidatePath("/teacher");
  revalidatePath("/teacher/exemptions");
  revalidatePath("/hod");
  revalidatePath("/hod/exemptions");
  revalidatePath("/student");
  revalidatePath("/student/exemptions");
  revalidatePath("/student/subjects");
  revalidateStudentFacingPaths(existing.studentId);

  return { ok: true, id: updated.id };
}
