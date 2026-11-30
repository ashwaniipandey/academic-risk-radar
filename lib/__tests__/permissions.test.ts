import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockFindUnique, mockEnrollmentFindFirst } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFindUnique: vi.fn(),
  mockEnrollmentFindFirst: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
    },
    enrollment: {
      findFirst: mockEnrollmentFindFirst,
    },
  },
}));

import {
  PermissionError,
  assertCanViewStudent,
  canViewStudent,
  requireRole,
  requireUser,
  type SessionUser,
} from "@/lib/permissions";

describe("lib/permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws 401 PermissionError when session is missing", async () => {
    mockAuth.mockResolvedValueOnce(null);
    await expect(requireUser()).rejects.toMatchObject({
      name: "PermissionError",
      status: 401,
    });
  });

  it("throws 403 PermissionError when user lacks required role", async () => {
    mockAuth.mockResolvedValueOnce({
      user: { id: "s1", role: "STUDENT", department: "CSE" },
    });
    await expect(requireRole("ADMIN", "MENTOR")).rejects.toMatchObject({
      name: "PermissionError",
      status: 403,
    });
  });

  it("allows a student to view self and blocks viewing another student", async () => {
    const student: SessionUser = {
      id: "student-1",
      role: "STUDENT",
      department: "CSE",
    };

    expect(await canViewStudent(student, "student-1")).toBe(true);
    expect(await canViewStudent(student, "student-2")).toBe(false);
    await expect(
      assertCanViewStudent(student, "student-2")
    ).rejects.toBeInstanceOf(PermissionError);
    expect(mockFindUnique).not.toHaveBeenCalled();
  });

  it("blocks a mentor from accessing another mentor's student", async () => {
    const mentor: SessionUser = {
      id: "mentor-1",
      role: "MENTOR",
      department: "CSE",
    };

    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-2",
      department: "CSE",
    });
    expect(await canViewStudent(mentor, "student-9")).toBe(false);

    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-1",
      department: "CSE",
    });
    expect(await canViewStudent(mentor, "student-1")).toBe(true);
  });

  it("blocks an HOD from accessing a student in another department", async () => {
    const hod: SessionUser = {
      id: "hod-1",
      role: "HOD",
      department: "CSE",
    };

    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-2",
      department: "ECE",
    });
    expect(await canViewStudent(hod, "student-5")).toBe(false);

    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-2",
      department: "CSE",
    });
    expect(await canViewStudent(hod, "student-6")).toBe(true);
  });

  it("allows an admin to view any student", async () => {
    const admin: SessionUser = {
      id: "admin-1",
      role: "ADMIN",
      department: null,
    };
    expect(await canViewStudent(admin, "any-student")).toBe(true);
  });

  it("allows TEACHER to view same-dept or assigned-subject student and blocks cross-dept unassigned student", async () => {
    const teacher: SessionUser = {
      id: "teacher-1",
      role: "TEACHER",
      department: "CSE",
    };

    // Same-department student -> allowed without needing enrollment check
    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-2",
      department: "CSE",
    });
    expect(await canViewStudent(teacher, "student-cse")).toBe(true);
    expect(mockEnrollmentFindFirst).not.toHaveBeenCalled();

    // Cross-department student enrolled in teacher's assigned subject -> allowed
    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-3",
      department: "ECE",
    });
    mockEnrollmentFindFirst.mockResolvedValueOnce({ id: "enr-1" });
    expect(await canViewStudent(teacher, "student-ece-enrolled")).toBe(true);

    // Cross-department student NOT enrolled in teacher's subjects -> blocked
    mockFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-3",
      department: "ECE",
    });
    mockEnrollmentFindFirst.mockResolvedValueOnce(null);
    expect(await canViewStudent(teacher, "student-ece-other")).toBe(false);
  });
});
