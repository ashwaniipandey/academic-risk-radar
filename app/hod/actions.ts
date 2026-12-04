"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import {
  assertCanViewStudent,
  PermissionError,
  requireRole,
} from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { computeOverallAttendance } from "@/lib/attendance";
import { resolveExamTerm } from "@/lib/admit-card";
import {
  createDisciplineRecordSchema,
  createFacultyNoteSchema,
  createStudentTaskSchema,
  updateDisciplineStatusSchema,
  type CreateDisciplineRecordInput,
  type CreateFacultyNoteInput,
  type CreateStudentTaskInput,
  type UpdateDisciplineStatusInput,
} from "@/lib/teacher/validation";
import {
  reviewExemptionSchema,
  type ReviewExemptionInput,
} from "@/lib/exemptions";

export async function sendMentorReminderAction(
  studentId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");
  await assertCanViewStudent(user, studentId);

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, name: true, mentorId: true, department: true },
  });

  if (!student || student.department !== user.department) {
    throw new PermissionError("Access denied to student record", 403);
  }

  if (!student.mentorId) {
    return { ok: false, error: "This student does not have an assigned mentor." };
  }

  await prisma.alert.create({
    data: {
      userId: student.mentorId,
      studentId: student.id,
      message: `HOD reminder: High-risk student ${student.name} has had no intervention in the last 14 days.`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "HOD_MENTOR_REMINDER",
    entity: "User",
    entityId: student.id,
    metadata: { mentorId: student.mentorId, department: user.department },
  });

  revalidatePath("/hod/unattended");
  revalidatePath("/hod");
  return { ok: true };
}

const UpdateEscalationSchema = z.object({
  escalationId: z.string().min(1),
  status: z.enum(["ACKNOWLEDGED", "RESOLVED"]),
  responseNote: z
    .string()
    .trim()
    .min(2, "Please enter a brief response note.")
    .max(1000),
});

export async function updateEscalationStatusAction(input: {
  escalationId: string;
  status: "ACKNOWLEDGED" | "RESOLVED";
  responseNote: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

  const parsed = UpdateEscalationSchema.safeParse(input);
  if (!parsed.success) {
    const errs = parsed.error.flatten().fieldErrors;
    return {
      ok: false,
      error:
        (Array.isArray(errs.responseNote) && errs.responseNote[0]) ||
        "Invalid escalation update.",
    };
  }

  const { escalationId, status, responseNote } = parsed.data;

  const escalation = await prisma.escalation.findUnique({
    where: { id: escalationId },
    select: {
      id: true,
      status: true,
      toRole: true,
      intervention: {
        select: {
          id: true,
          mentorId: true,
          student: { select: { id: true, name: true, department: true } },
        },
      },
    },
  });

  if (!escalation) {
    return { ok: false, error: "Escalation not found." };
  }

  if (
    escalation.toRole !== "HOD" ||
    !user.department ||
    escalation.intervention.student.department !== user.department
  ) {
    throw new PermissionError("Access denied to escalation", 403);
  }

  await prisma.escalation.update({
    where: { id: escalationId },
    data: { status },
  });

  await prisma.alert.create({
    data: {
      userId: escalation.intervention.mentorId,
      studentId: escalation.intervention.student.id,
      message: `HOD updated escalation for ${escalation.intervention.student.name} to ${status}: ${responseNote}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "ESCALATION_STATUS_UPDATED",
    entity: "Escalation",
    entityId: escalation.id,
    metadata: {
      fromStatus: escalation.status,
      toStatus: status,
      responseNote,
      studentId: escalation.intervention.student.id,
    },
  });

  revalidatePath("/hod/escalations");
  revalidatePath("/hod");
  return { ok: true };
}

function revalidateHodStudentPaths(studentId: string) {
  revalidatePath("/hod");
  revalidatePath("/hod/discipline");
  revalidatePath(`/hod/students/${studentId}`);
  revalidatePath("/teacher");
  revalidatePath("/teacher/discipline");
  revalidatePath("/teacher/tasks-notes");
  revalidatePath(`/teacher/students/${studentId}`);
  revalidatePath("/mentor");
  revalidatePath(`/mentor/students/${studentId}`);
  revalidatePath("/student");
  revalidatePath("/student/action-plan");
}

export async function hodCreateDisciplineRecordAction(
  input: CreateDisciplineRecordInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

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

  if (!student || !user.department || student.department !== user.department) {
    throw new PermissionError("Access denied to student record", 403);
  }

  const incidentDate =
    data.incidentDate && data.incidentDate.trim()
      ? new Date(data.incidentDate.trim())
      : new Date();

  const created = await prisma.disciplineRecord.create({
    data: {
      studentId: data.studentId,
      reportedById: user.id,
      category: data.category,
      severity: data.severity,
      title: data.title,
      description: data.description,
      actionTaken: data.actionTaken?.trim() || null,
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
      actorRole: "HOD",
      studentId: data.studentId,
      category: data.category,
      severity: data.severity,
      title: data.title,
    },
  });

  if (student.mentorId) {
    await prisma.alert.create({
      data: {
        userId: student.mentorId,
        studentId: student.id,
        message: `HOD logged ${data.category.replace(/_/g, " ")} (${data.severity}) case for ${student.name}: ${data.title}`,
        read: false,
      },
    });
  }

  revalidateHodStudentPaths(data.studentId);
  return { ok: true, id: created.id };
}

export async function hodUpdateDisciplineStatusAction(
  input: UpdateDisciplineStatusInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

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
    select: {
      id: true,
      studentId: true,
      reportedById: true,
      title: true,
      student: { select: { id: true, name: true, mentorId: true, department: true } },
    },
  });

  if (!existing) {
    return { ok: false, error: "Discipline record not found." };
  }

  await assertCanViewStudent(user, existing.studentId);

  if (!user.department || existing.student.department !== user.department) {
    throw new PermissionError("Access denied to discipline record", 403);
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
      actorRole: "HOD",
      studentId: existing.studentId,
      status: data.status,
    },
  });

  const recipients = new Set<string>();
  if (existing.reportedById && existing.reportedById !== user.id) {
    recipients.add(existing.reportedById);
  }
  if (existing.student.mentorId && existing.student.mentorId !== user.id) {
    recipients.add(existing.student.mentorId);
  }

  const statusText = data.status.replace(/_/g, " ");
  for (const recipientId of recipients) {
    await prisma.alert.create({
      data: {
        userId: recipientId,
        studentId: existing.student.id,
        message: `HOD updated discipline case (${existing.title}) for ${existing.student.name} to ${statusText}.`,
        read: false,
      },
    });
  }

  revalidateHodStudentPaths(existing.studentId);
  return { ok: true };
}

export async function hodAssignTaskAction(
  input: CreateStudentTaskInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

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
      message: `New task assigned by Department HOD ${user.name ?? ""}: ${data.title}`.trim(),
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_TASK_CREATED",
    entity: "StudentTask",
    entityId: created.id,
    metadata: {
      actorRole: "HOD",
      studentId: data.studentId,
      subjectId: data.subjectId?.trim() || null,
      title: data.title,
      dueDate: data.dueDate,
    },
  });

  revalidateHodStudentPaths(data.studentId);
  return { ok: true, id: created.id };
}

export async function hodAddFacultyNoteAction(
  input: CreateFacultyNoteInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

  const parsed = createFacultyNoteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid note input.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const student = await prisma.user.findUnique({
    where: { id: data.studentId },
    select: { id: true, name: true, mentorId: true, department: true },
  });

  if (!student || !user.department || student.department !== user.department) {
    throw new PermissionError("Access denied to student record", 403);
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
      actorRole: "HOD",
      studentId: data.studentId,
      visibility: data.visibility,
      title: data.title,
    },
  });

  const hodLabel = user.name ? `HOD ${user.name}` : "Department HOD";
  if (data.visibility === "SHARED_WITH_STUDENT") {
    await prisma.alert.create({
      data: {
        userId: data.studentId,
        studentId: data.studentId,
        message: `New note from ${hodLabel}: ${data.title}`,
        read: false,
      },
    });
  } else if (student.mentorId) {
    await prisma.alert.create({
      data: {
        userId: student.mentorId,
        studentId: data.studentId,
        message: `Note from ${hodLabel} regarding ${student.name}: ${data.title}`,
        read: false,
      },
    });
  }

  revalidateHodStudentPaths(data.studentId);
  return { ok: true, id: created.id };
}

const ReviewCondonationSchema = z.object({
  condonationId: z.string().trim().optional(),
  studentId: z.string().trim().min(1, "Student ID is required."),
  term: z.string().trim().optional(),
  decision: z.enum(["APPROVE", "REJECT"]),
  remarks: z
    .string()
    .trim()
    .min(3, "Please enter review remarks (at least 3 characters).")
    .max(500, "Review remarks cannot exceed 500 characters."),
});

export async function reviewCondonation(input: {
  condonationId?: string;
  studentId: string;
  term?: string;
  decision: "APPROVE" | "REJECT";
  remarks: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

  const parsed = ReviewCondonationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid condonation decision.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const student = await prisma.user.findUnique({
    where: { id: data.studentId },
    select: {
      id: true,
      name: true,
      department: true,
      mentorId: true,
      studentProfile: {
        select: { currentSemester: true },
      },
      academicRecords: {
        select: {
          subjectId: true,
          period: true,
          lecturesHeld: true,
          lecturesAttended: true,
          attendancePct: true,
        },
      },
    },
  });

  if (!student || !user.department || student.department !== user.department) {
    throw new PermissionError("Access denied to student condonation record", 403);
  }

  const overall = computeOverallAttendance(student.academicRecords, 75);
  const resolvedTerm =
    data.term?.trim() || resolveExamTerm(student.studentProfile?.currentSemester);
  const nextStatus = data.decision === "APPROVE" ? "APPROVED" : "REJECTED";

  // Ensure StudentProfile row exists to satisfy foreign key constraint
  await prisma.studentProfile.upsert({
    where: { studentId: student.id },
    create: { studentId: student.id },
    update: {},
  });

  const saved = data.condonationId
    ? await prisma.admitCardCondonation.update({
        where: { id: data.condonationId },
        data: {
          status: nextStatus,
          reviewedBy: user.id,
          reviewRemarks: data.remarks,
          reviewedAt: new Date(),
        },
        select: { id: true },
      })
    : await prisma.admitCardCondonation.upsert({
        where: {
          studentId_term: {
            studentId: student.id,
            term: resolvedTerm,
          },
        },
        create: {
          studentId: student.id,
          term: resolvedTerm,
          attendancePct: overall.overallAttendancePct,
          status: nextStatus,
          reason: "HOD Desk Direct Review",
          reviewedBy: user.id,
          reviewRemarks: data.remarks,
          reviewedAt: new Date(),
        },
        update: {
          attendancePct: overall.overallAttendancePct,
          status: nextStatus,
          reviewedBy: user.id,
          reviewRemarks: data.remarks,
          reviewedAt: new Date(),
        },
        select: { id: true },
      });

  await prisma.alert.create({
    data: {
      userId: student.id,
      studentId: student.id,
      message: `End-Term Admit Card Condonation ${nextStatus} by HOD (${user.name ?? "HOD"}): ${data.remarks}`,
      read: false,
    },
  });

  if (student.mentorId && student.mentorId !== user.id) {
    await prisma.alert.create({
      data: {
        userId: student.mentorId,
        studentId: student.id,
        message: `HOD ${nextStatus.toLowerCase()} exam condonation for ${student.name}: ${data.remarks}`,
        read: false,
      },
    });
  }

  await logAudit({
    actorId: user.id,
    action: "ADMIT_CARD_CONDONATION_REVIEWED",
    entity: "AdmitCardCondonation",
    entityId: saved.id,
    metadata: {
      studentId: student.id,
      term: resolvedTerm,
      decision: data.decision,
      status: nextStatus,
      remarks: data.remarks,
    },
  });

  revalidatePath("/hod");
  revalidatePath("/hod/condonation");
  revalidatePath("/student");
  revalidatePath("/student/admit-card");
  revalidateHodStudentPaths(student.id);

  return { ok: true, id: saved.id };
}

export async function reviewExemption(
  input: ReviewExemptionInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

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
      studentProfile: {
        select: {
          student: { select: { department: true } },
        },
      },
    },
  });

  if (!existing) {
    return { ok: false, error: "Exemption request not found." };
  }

  await assertCanViewStudent(user, existing.studentId);

  const studentDept = existing.studentProfile.student.department;
  if (!user.department || studentDept !== user.department) {
    throw new PermissionError("Access denied to student record", 403);
  }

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
      message: `Your ${existing.subjectCode} OD/Medical exemption (${existing.missedLecturesCount} lectures) was ${nextStatus} by HOD (${user.name ?? "HOD"}): ${data.remarks}`,
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "ATTENDANCE_EXEMPTION_REVIEWED",
    entity: "AttendanceExemption",
    entityId: updated.id,
    metadata: {
      actorRole: "HOD",
      studentId: existing.studentId,
      subjectCode: existing.subjectCode,
      missedLecturesCount: existing.missedLecturesCount,
      fromStatus: existing.status,
      toStatus: nextStatus,
      remarks: data.remarks,
    },
  });

  revalidatePath("/hod");
  revalidatePath("/hod/exemptions");
  revalidatePath("/teacher");
  revalidatePath("/teacher/exemptions");
  revalidatePath("/student");
  revalidatePath("/student/exemptions");
  revalidatePath("/student/subjects");
  revalidateHodStudentPaths(existing.studentId);

  return { ok: true, id: updated.id };
}
