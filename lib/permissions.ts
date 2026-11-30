import type { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
  department: string | null;
}

export class PermissionError extends Error {
  readonly status: 401 | 403;

  constructor(message: string, status: 401 | 403) {
    super(message);
    this.name = "PermissionError";
    this.status = status;
  }
}

export function getRoleHomePath(role: Role): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "MENTOR":
      return "/mentor";
    case "TEACHER":
      return "/teacher";
    case "HOD":
      return "/hod";
    case "ADMIN":
      return "/admin";
  }
}

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    throw new PermissionError("Authentication required", 401);
  }
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
    department: session.user.department ?? null,
  };
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    throw new PermissionError("Insufficient permissions", 403);
  }
  return user;
}

export async function canViewStudent(
  user: SessionUser,
  studentId: string
): Promise<boolean> {
  if (user.role === "ADMIN") {
    return true;
  }

  if (user.role === "STUDENT") {
    return user.id === studentId;
  }

  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { role: true, mentorId: true, department: true },
  });

  if (!student || student.role !== "STUDENT") {
    return false;
  }

  if (user.role === "MENTOR") {
    return student.mentorId === user.id;
  }

  if (user.role === "TEACHER") {
    if (user.department && student.department === user.department) {
      return true;
    }
    const enrolled = await prisma.enrollment.findFirst({
      where: {
        studentId,
        subject: { teacherAssignments: { some: { teacherId: user.id } } },
      },
      select: { id: true },
    });
    return Boolean(enrolled);
  }

  if (user.role === "HOD") {
    return Boolean(user.department && student.department === user.department);
  }

  return false;
}

export async function assertCanViewStudent(
  user: SessionUser,
  studentId: string
): Promise<void> {
  const allowed = await canViewStudent(user, studentId);
  if (!allowed) {
    throw new PermissionError("Access denied to student record", 403);
  }
}

export function toPermissionResponse(error: unknown): NextResponse | null {
  if (error instanceof PermissionError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return null;
}
