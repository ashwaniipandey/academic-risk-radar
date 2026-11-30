"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Role, DataSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { generateTempPassword } from "@/lib/password";
import { createPasswordToken } from "@/lib/password-token";
import { sendTemplatedEmail } from "@/lib/email";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

// ─── Zod schemas ────────────────────────────────────────────────────────────

const CreateUserSchema = z
  .object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email"),
    role: z.enum(["STUDENT", "MENTOR", "TEACHER", "HOD", "ADMIN"]),
    department: z.string().optional(),
    source: z.enum(["DEMO", "UCI", "LPU"]).default("DEMO"),
    mentorId: z.string().optional(),
    subjectIds: z.array(z.string().min(1)).optional(),
  })
  .superRefine((val, ctx) => {
    if (["STUDENT", "MENTOR", "TEACHER", "HOD"].includes(val.role) && !val.department) {
      ctx.addIssue({
        code: "custom",
        path: ["department"],
        message: "Department is required for this role",
      });
    }
    if (val.role === "STUDENT" && !val.mentorId) {
      ctx.addIssue({
        code: "custom",
        path: ["mentorId"],
        message: "Mentor is required for a student",
      });
    }
  });

const EditUserSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1, "Name is required"),
    role: z.enum(["STUDENT", "MENTOR", "TEACHER", "HOD", "ADMIN"]),
    department: z.string().optional(),
    mentorId: z.string().optional(),
    subjectIds: z.array(z.string().min(1)).optional(),
  })
  .superRefine((val, ctx) => {
    if (["STUDENT", "MENTOR", "TEACHER", "HOD"].includes(val.role) && !val.department) {
      ctx.addIssue({
        code: "custom",
        path: ["department"],
        message: "Department is required for this role",
      });
    }
  });

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

// ─── Helpers ────────────────────────────────────────────────────────────────

function safeZodError(err: z.ZodError): {
  error: string;
  fieldErrors: Record<string, string[]>;
} {
  return {
    error: "Validation failed",
    fieldErrors: Object.fromEntries(
      Object.entries(err.flatten().fieldErrors).filter(
        ([, v]) => Array.isArray(v) && v.length > 0
      )
    ) as Record<string, string[]>,
  };
}

// ─── Create user ─────────────────────────────────────────────────────────────

export async function createUserAction(
  raw: unknown
): Promise<ActionResult<{ tempPassword: string }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = CreateUserSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, ...safeZodError(parsed.error) };

  const data = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    return {
      ok: false,
      error: "Validation failed",
      fieldErrors: { email: ["Email is already in use"] },
    };
  }

  const { password, hash } = await generateTempPassword();

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email.trim().toLowerCase(),
      role: data.role as Role,
      department: data.department ?? null,
      source: data.source as DataSource,
      mentorId: data.mentorId ?? null,
      passwordHash: hash,
      mustChangePassword: true,
      active: true,
    },
    select: { id: true, email: true, role: true },
  });

  if (data.role === "TEACHER" && data.subjectIds && data.subjectIds.length > 0) {
    await prisma.teacherSubject.createMany({
      data: data.subjectIds.map((subjectId) => ({
        teacherId: user.id,
        subjectId,
      })),
      skipDuplicates: true,
    });
  }

  await logAudit({
    actorId: actor.id,
    action: "USER_CREATED",
    entity: "User",
    entityId: user.id,
    metadata: {
      email: user.email,
      role: user.role,
      department: data.department,
    },
  });

  revalidatePath("/admin/users");
  return { ok: true, data: { tempPassword: password } };
}

// ─── Edit user ───────────────────────────────────────────────────────────────

export async function editUserAction(
  raw: unknown
): Promise<ActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = EditUserSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, ...safeZodError(parsed.error) };

  const data = parsed.data;

  const before = await prisma.user.findUnique({
    where: { id: data.id },
    select: { id: true, name: true, role: true, department: true, mentorId: true },
  });
  if (!before) return { ok: false, error: "User not found" };

  await prisma.user.update({
    where: { id: data.id },
    data: {
      name: data.name,
      role: data.role as Role,
      department: data.department ?? null,
      mentorId: data.mentorId ?? null,
    },
  });

  if (data.role === "TEACHER" && Array.isArray(data.subjectIds)) {
    await prisma.teacherSubject.deleteMany({ where: { teacherId: data.id } });
    if (data.subjectIds.length > 0) {
      await prisma.teacherSubject.createMany({
        data: data.subjectIds.map((subjectId) => ({
          teacherId: data.id,
          subjectId,
        })),
        skipDuplicates: true,
      });
    }
  }

  await logAudit({
    actorId: actor.id,
    action: "USER_EDITED",
    entity: "User",
    entityId: data.id,
    metadata: {
      before: {
        name: before.name,
        role: before.role,
        department: before.department,
        mentorId: before.mentorId,
      },
      after: {
        name: data.name,
        role: data.role,
        department: data.department,
        mentorId: data.mentorId,
      },
    },
  });

  revalidatePath("/admin/users");
  return { ok: true, data: undefined };
}

// ─── Toggle active ────────────────────────────────────────────────────────────

export async function toggleUserActiveAction(
  targetId: string,
  active: boolean
): Promise<ActionResult<void>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  if (actor.id === targetId) {
    return { ok: false, error: "Admin cannot deactivate or reactivate themselves" };
  }

  await prisma.user.update({ where: { id: targetId }, data: { active } });

  await logAudit({
    actorId: actor.id,
    action: active ? "USER_ACTIVATED" : "USER_DEACTIVATED",
    entity: "User",
    entityId: targetId,
    metadata: { active },
  });

  revalidatePath("/admin/users");
  return { ok: true, data: undefined };
}

// ─── Reset password ───────────────────────────────────────────────────────────

export async function resetPasswordAction(
  targetId: string
): Promise<ActionResult<{ tempPassword: string }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const { password, hash } = await generateTempPassword();

  await prisma.user.update({
    where: { id: targetId },
    data: { passwordHash: hash, mustChangePassword: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "PASSWORD_RESET",
    entity: "User",
    entityId: targetId,
    metadata: {},
  });

  revalidatePath("/admin/users");
  return { ok: true, data: { tempPassword: password } };
}

// ─── Bulk assign mentor ───────────────────────────────────────────────────────

export async function bulkAssignMentorAction(
  studentIds: string[],
  mentorId: string
): Promise<ActionResult<{ count: number }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  if (!studentIds.length || !mentorId) {
    return { ok: false, error: "Select at least one student and a mentor" };
  }

  const mentor = await prisma.user.findUnique({
    where: { id: mentorId, role: "MENTOR", active: true },
    select: { id: true },
  });
  if (!mentor) return { ok: false, error: "Mentor not found or inactive" };

  const result = await prisma.user.updateMany({
    where: { id: { in: studentIds }, role: "STUDENT" },
    data: { mentorId },
  });

  await logAudit({
    actorId: actor.id,
    action: "MENTOR_BULK_ASSIGNED",
    entity: "User",
    entityId: mentorId,
    metadata: { studentIds, count: result.count },
  });

  revalidatePath("/admin/users");
  return { ok: true, data: { count: result.count } };
}

export async function sendUserInviteAction(
  userId: string
): Promise<ActionResult<{ sent: boolean }>> {
  let actor: SessionUser;
  try {
    actor = await requireRole("ADMIN");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsedId = z.string().min(1).safeParse(userId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid user ID" };
  }

  const rl = await consumeRateLimit({
    key: `invite:${actor.id}`,
    ...RATE_LIMITS.invite,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many invite requests (429). Please wait a few minutes and try again.",
    };
  }

  const target = await prisma.user.findUnique({
    where: { id: parsedId.data },
    select: { id: true, name: true, email: true, active: true },
  });
  if (!target || !target.active) {
    return { ok: false, error: "User not found or inactive" };
  }

  const rawToken = await createPasswordToken(target.id);
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000";
  const link = `${appUrl.replace(/\/$/, "")}/set-password/${rawToken}`;

  const emailRes = await sendTemplatedEmail({
    to: target.email,
    toUserId: target.id,
    templateKey: "invite",
    variables: { name: target.name, link },
  });

  await logAudit({
    actorId: actor.id,
    action: "USER_INVITE_SENT",
    entity: "User",
    entityId: target.id,
    metadata: { ok: emailRes.ok },
  });

  if (!emailRes.ok) {
    return { ok: false, error: emailRes.error ?? "Failed to send invite email" };
  }
  return { ok: true, data: { sent: true } };
}

// ─── Queries (used server-side) ───────────────────────────────────────────────

export type SubjectOption = {
  id: string;
  code: string;
  name: string;
  department: string;
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string | null;
  active: boolean;
  source: DataSource;
  mentor: { id: string; name: string } | null;
  teacherSubjectIds?: string[];
};

export async function fetchUsers(params: {
  search?: string;
  role?: Role | "";
  department?: string;
  status?: "active" | "inactive" | "";
  page?: number;
}): Promise<{ users: UserRow[]; total: number }> {
  await requireRole("ADMIN");
  const { search, role, department, status, page = 1 } = params;
  const take = 20;
  const skip = (page - 1) * take;

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(role ? { role } : {}),
    ...(department ? { department } : {}),
    ...(status === "active"
      ? { active: true }
      : status === "inactive"
        ? { active: false }
        : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      take,
      skip,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        department: true,
        active: true,
        source: true,
        mentor: { select: { id: true, name: true } },
        teacherSubjects: { select: { subjectId: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const mapped: UserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    department: u.department,
    active: u.active,
    source: u.source,
    mentor: u.mentor,
    teacherSubjectIds: u.teacherSubjects.map((ts) => ts.subjectId),
  }));

  return { users: mapped, total };
}

export async function fetchSubjects(): Promise<SubjectOption[]> {
  await requireRole("ADMIN");
  return prisma.subject.findMany({
    select: { id: true, code: true, name: true, department: true },
    orderBy: [{ department: "asc" }, { code: "asc" }],
  });
}

export async function fetchActiveMentors(): Promise<
  { id: string; name: string; department: string | null }[]
> {
  await requireRole("ADMIN");
  return prisma.user.findMany({
    where: { role: "MENTOR", active: true },
    select: { id: true, name: true, department: true },
    orderBy: { name: "asc" },
  });
}

export async function fetchUnassignedStudentsCount(): Promise<number> {
  await requireRole("ADMIN");
  return prisma.user.count({
    where: { role: "STUDENT", active: true, mentorId: null },
  });
}
