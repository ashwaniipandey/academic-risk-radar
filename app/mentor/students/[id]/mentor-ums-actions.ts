"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod/v4";
import {
  assertCanViewStudent,
  requireRole,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import {
  createFacultyNoteSchema,
  createStudentTaskSchema,
  type CreateFacultyNoteInput,
  type CreateStudentTaskInput,
} from "@/lib/teacher/validation";

const mentorUpdateProfileSchema = z.object({
  studentId: z.string().trim().min(1, "Student is required."),
  regNo: z.string().trim().max(40, "Reg No cannot exceed 40 characters.").optional(),
  section: z.string().trim().max(20, "Section cannot exceed 20 characters.").optional(),
  batch: z.string().trim().max(20, "Batch cannot exceed 20 characters.").optional(),
  currentSemester: z
    .string()
    .trim()
    .max(20, "Semester cannot exceed 20 characters.")
    .optional(),
  cgpa: z
    .union([
      z.literal(""),
      z.coerce
        .number()
        .min(0, "CGPA must be between 0 and 10.")
        .max(10, "CGPA must be between 0 and 10."),
    ])
    .optional(),
  residenceType: z.enum(["HOSTELLER", "DAY_SCHOLAR"]),
  hostelName: z
    .string()
    .trim()
    .max(80, "Hostel name cannot exceed 80 characters.")
    .optional(),
  roomNumber: z
    .string()
    .trim()
    .max(30, "Room number cannot exceed 30 characters.")
    .optional(),
  phone: z.string().trim().max(30, "Phone cannot exceed 30 characters.").optional(),
  guardianName: z
    .string()
    .trim()
    .max(80, "Guardian name cannot exceed 80 characters.")
    .optional(),
  guardianPhone: z
    .string()
    .trim()
    .max(30, "Guardian phone cannot exceed 30 characters.")
    .optional(),
});

export type MentorUpdateProfileInput = z.input<typeof mentorUpdateProfileSchema>;

function revalidateProfilePaths(studentId: string) {
  revalidatePath("/student");
  revalidatePath("/student/action-plan");
  revalidatePath("/mentor");
  revalidatePath("/mentor/students");
  revalidatePath(`/mentor/students/${studentId}`);
  revalidatePath(`/hod/students/${studentId}`);
  revalidatePath(`/teacher/students/${studentId}`);
  revalidatePath(`/admin/students/${studentId}`);
}

export async function mentorAssignTaskAction(
  input: CreateStudentTaskInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("MENTOR");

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
      message: `New task assigned by Mentor ${user.name ?? ""}: ${data.title}`.trim(),
      read: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "STUDENT_TASK_CREATED",
    entity: "StudentTask",
    entityId: created.id,
    metadata: {
      actorRole: "MENTOR",
      studentId: data.studentId,
      subjectId: data.subjectId?.trim() || null,
      title: data.title,
      dueDate: data.dueDate,
    },
  });

  revalidateProfilePaths(data.studentId);
  revalidatePath("/teacher/tasks-notes");

  return { ok: true, id: created.id };
}

export async function mentorAddFacultyNoteAction(
  input: CreateFacultyNoteInput
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await requireRole("MENTOR");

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
    select: { id: true, name: true, department: true },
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
      actorRole: "MENTOR",
      studentId: data.studentId,
      visibility: data.visibility,
      title: data.title,
    },
  });

  const mentorLabel = user.name ? `Mentor ${user.name}` : "Mentor";

  if (data.visibility === "MENTOR_AND_HOD" && student.department) {
    const hods = await prisma.user.findMany({
      where: {
        role: "HOD",
        active: true,
        department: student.department,
      },
      select: { id: true },
    });
    for (const h of hods) {
      await prisma.alert.create({
        data: {
          userId: h.id,
          studentId: data.studentId,
          message: `Note from ${mentorLabel} regarding ${student.name}: ${data.title}`,
          read: false,
        },
      });
    }
  } else if (data.visibility === "SHARED_WITH_STUDENT") {
    await prisma.alert.create({
      data: {
        userId: data.studentId,
        studentId: data.studentId,
        message: `New note from ${mentorLabel}: ${data.title}`,
        read: false,
      },
    });
  }

  revalidateProfilePaths(data.studentId);
  revalidatePath("/teacher/tasks-notes");

  return { ok: true, id: created.id };
}

export async function mentorUpdateStudentProfileAction(
  input: MentorUpdateProfileInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("MENTOR");

  const parsed = mentorUpdateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid student profile input.",
    };
  }

  const data = parsed.data;
  await assertCanViewStudent(user, data.studentId);

  const normalizedRegNo = data.regNo?.trim() || null;

  if (normalizedRegNo) {
    const conflict = await prisma.studentProfile.findFirst({
      where: {
        regNo: normalizedRegNo,
        NOT: { studentId: data.studentId },
      },
      select: { id: true },
    });
    if (conflict) {
      return {
        ok: false,
        error: `Registration number "${normalizedRegNo}" is already assigned to another student.`,
      };
    }
  }

  const cgpaVal =
    data.cgpa === undefined || data.cgpa === "" ? null : Number(data.cgpa);

  const payload = {
    regNo: normalizedRegNo,
    section: data.section?.trim() || null,
    batch: data.batch?.trim() || null,
    currentSemester: data.currentSemester?.trim() || null,
    cgpa: cgpaVal,
    residenceType: data.residenceType,
    hostelName:
      data.residenceType === "HOSTELLER" ? data.hostelName?.trim() || null : null,
    roomNumber:
      data.residenceType === "HOSTELLER" ? data.roomNumber?.trim() || null : null,
    phone: data.phone?.trim() || null,
    guardianName: data.guardianName?.trim() || null,
    guardianPhone: data.guardianPhone?.trim() || null,
  };

  try {
    await prisma.studentProfile.upsert({
      where: { studentId: data.studentId },
      create: { studentId: data.studentId, ...payload },
      update: payload,
    });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return {
        ok: false,
        error: "That registration number is already in use by another student.",
      };
    }
    throw err;
  }

  await logAudit({
    actorId: user.id,
    action: "STUDENT_PROFILE_UPDATED",
    entity: "User",
    entityId: data.studentId,
    metadata: {
      actorRole: "MENTOR",
      residenceType: payload.residenceType,
      hasRegNo: Boolean(payload.regNo),
    },
  });

  revalidateProfilePaths(data.studentId);

  return { ok: true };
}
