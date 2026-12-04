import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockPrisma, mockRecalculate } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockRecalculate: vi.fn(),
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    enrollment: {
      findFirst: vi.fn(),
    },
    academicRecord: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    disciplineRecord: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    studentTask: {
      create: vi.fn(),
    },
    facultyNote: {
      create: vi.fn(),
    },
    alert: {
      create: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/risk/service", () => ({
  recalculateStudent: mockRecalculate,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { recordAcademicUpdateSchema } from "@/lib/teacher/validation";
import {
  createDisciplineRecordAction,
  recordAcademicUpdateAction,
} from "@/app/teacher/actions";

describe("teacher actions & validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: {
        id: "teacher-cse",
        name: "Prof. Sharma",
        email: "sharma@uni.edu",
        role: "TEACHER",
        department: "CSE",
      },
    });
  });

  it("rejects lecturesAttended > lecturesHeld in Zod validation and server action", async () => {
    const parsed = recordAcademicUpdateSchema.safeParse({
      studentId: "stu-1",
      subjectId: "sub-1",
      period: "2026-11",
      lecturesHeld: 20,
      lecturesAttended: 22,
      internalMarks: 70,
      maxMarks: 100,
      assignmentsSubmitted: 2,
      assignmentsTotal: 3,
    });
    expect(parsed.success).toBe(false);

    const res = await recordAcademicUpdateAction({
      studentId: "stu-1",
      subjectId: "sub-1",
      period: "2026-11",
      lecturesHeld: 20,
      lecturesAttended: 22,
      internalMarks: 70,
      maxMarks: 100,
      assignmentsSubmitted: 2,
      assignmentsTotal: 3,
    });
    expect(res.ok).toBe(false);
    expect(mockPrisma.academicRecord.upsert).not.toHaveBeenCalled();
  });

  it("auto-computes attendancePct, upserts AcademicRecord, audits, and recalculates risk", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-1",
        department: "CSE",
      })
      .mockResolvedValueOnce({ source: "LPU" });

    mockPrisma.academicRecord.findUnique.mockResolvedValueOnce(null);
    mockPrisma.academicRecord.upsert.mockResolvedValueOnce({ id: "rec-1" });
    mockRecalculate.mockResolvedValueOnce({
      score: 48,
      level: "MEDIUM",
      alertCreated: false,
    });

    const res = await recordAcademicUpdateAction({
      studentId: "stu-1",
      subjectId: "sub-1",
      period: "2026-11",
      lecturesHeld: 23,
      lecturesAttended: 17,
      internalMarks: 68,
      maxMarks: 100,
      grade: "b+",
      assignmentsSubmitted: 3,
      assignmentsTotal: 4,
    });

    expect(res).toEqual({ ok: true, attendancePct: 73.9 });
    expect(mockPrisma.academicRecord.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          lecturesHeld: 23,
          lecturesAttended: 17,
          attendancePct: 73.9,
          grade: "B+",
        }),
      })
    );
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "teacher-cse",
          action: "TEACHER_ACADEMIC_RECORD_UPDATED",
          entityId: "rec-1",
        }),
      })
    );
    expect(mockRecalculate).toHaveBeenCalledWith("stu-1");
  });

  it("creates alerts for both Mentor and Department HOD when logging a UMC case", async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-cse",
        department: "CSE",
      })
      .mockResolvedValueOnce({
        id: "stu-1",
        name: "Rohan Verma",
        mentorId: "mentor-cse",
        department: "CSE",
      });

    mockPrisma.disciplineRecord.create.mockResolvedValueOnce({ id: "disc-1" });
    mockPrisma.user.findMany.mockResolvedValueOnce([{ id: "hod-cse" }]);

    const res = await createDisciplineRecordAction({
      studentId: "stu-1",
      category: "UMC",
      severity: "HIGH",
      title: "Unauthorized material in Mid-Term Exam",
      description: "Handwritten notes discovered on desk during CS201 exam.",
      actionTaken: "Answer booklet sealed for committee review.",
    });

    expect(res).toEqual({ ok: true, id: "disc-1" });
    expect(mockPrisma.alert.create).toHaveBeenCalledTimes(2);
    expect(mockPrisma.alert.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "mentor-cse",
          studentId: "stu-1",
          read: false,
        }),
      })
    );
    expect(mockPrisma.alert.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "hod-cse",
          studentId: "stu-1",
          read: false,
        }),
      })
    );
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "DISCIPLINE_RECORD_CREATED",
          entityId: "disc-1",
        }),
      })
    );
  });

  it("routes UMC referral notifications strictly to HOD or Mentor when referTo is set", async () => {
    // 1. Refer to HOD only
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-cse",
        department: "CSE",
      })
      .mockResolvedValueOnce({
        id: "stu-1",
        name: "Rohan Verma",
        mentorId: "mentor-cse",
        department: "CSE",
      });
    mockPrisma.disciplineRecord.create.mockResolvedValueOnce({ id: "disc-hod" });
    mockPrisma.user.findMany.mockResolvedValueOnce([{ id: "hod-cse" }]);

    const hodOnly = await createDisciplineRecordAction({
      studentId: "stu-1",
      category: "UMC",
      severity: "HIGH",
      title: "HOD-referred case",
      description: "Referred strictly to department HOD.",
      referTo: "HOD",
    });

    expect(hodOnly).toEqual({ ok: true, id: "disc-hod" });
    expect(mockPrisma.alert.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.alert.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "hod-cse" }),
      })
    );

    vi.clearAllMocks();
    mockAuth.mockResolvedValue({
      user: {
        id: "teacher-cse",
        name: "Prof. Sharma",
        email: "sharma@uni.edu",
        role: "TEACHER",
        department: "CSE",
      },
    });

    // 2. Refer to Assigned Mentor only
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-cse",
        department: "CSE",
      })
      .mockResolvedValueOnce({
        id: "stu-1",
        name: "Rohan Verma",
        mentorId: "mentor-cse",
        department: "CSE",
      });
    mockPrisma.disciplineRecord.create.mockResolvedValueOnce({ id: "disc-m" });

    const mentorOnly = await createDisciplineRecordAction({
      studentId: "stu-1",
      category: "DISCIPLINE",
      severity: "MEDIUM",
      title: "Mentor counselling referral",
      description: "Referred to assigned mentor for follow-up.",
      referTo: "MENTOR",
    });

    expect(mentorOnly).toEqual({ ok: true, id: "disc-m" });
    expect(mockPrisma.alert.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.alert.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "mentor-cse" }),
      })
    );
  });
});
