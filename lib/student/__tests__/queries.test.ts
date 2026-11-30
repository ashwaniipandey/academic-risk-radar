import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockUserFindUnique,
  mockAcademicRecordFindMany,
  mockRiskScoreFindMany,
  mockInterventionFindMany,
  mockEnrollmentFindMany,
  mockStudentTaskFindMany,
  mockFacultyNoteFindMany,
} = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockAcademicRecordFindMany: vi.fn(),
  mockRiskScoreFindMany: vi.fn(),
  mockInterventionFindMany: vi.fn(),
  mockEnrollmentFindMany: vi.fn(),
  mockStudentTaskFindMany: vi.fn(),
  mockFacultyNoteFindMany: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mockUserFindUnique },
    academicRecord: { findMany: mockAcademicRecordFindMany },
    riskScore: { findMany: mockRiskScoreFindMany },
    intervention: { findMany: mockInterventionFindMany },
    enrollment: { findMany: mockEnrollmentFindMany },
    studentTask: { findMany: mockStudentTaskFindMany },
    facultyNote: { findMany: mockFacultyNoteFindMany },
  },
}));

import {
  getStudentMeetings,
  getStudentExportData,
  getStudentTasksAndSharedNotes,
} from "@/lib/student/queries";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("student queries privacy", () => {
  it("getStudentMeetings never selects private notes", async () => {
    mockInterventionFindMany.mockResolvedValueOnce([]);
    await getStudentMeetings("student-1");
    expect(mockInterventionFindMany).toHaveBeenCalledTimes(1);
    const callArg = mockInterventionFindMany.mock.calls[0][0];
    expect(callArg.where.studentId).toBe("student-1");
    expect(callArg.select.sharedNotes).toBe(true);
    expect(callArg.select.notes).toBeUndefined();
  });

  it("getStudentExportData never selects private notes", async () => {
    mockUserFindUnique.mockResolvedValueOnce({ id: "student-1", name: "Alice" });
    mockAcademicRecordFindMany.mockResolvedValueOnce([]);
    mockRiskScoreFindMany.mockResolvedValueOnce([]);
    mockInterventionFindMany.mockResolvedValueOnce([]);
    mockEnrollmentFindMany.mockResolvedValueOnce([]);

    const exported = await getStudentExportData("student-1");
    expect(mockInterventionFindMany).toHaveBeenCalledTimes(1);
    const callArg = mockInterventionFindMany.mock.calls[0][0];
    expect(callArg.where.studentId).toBe("student-1");
    expect(callArg.select.sharedNotes).toBe(true);
    expect(callArg.select.notes).toBeUndefined();
    expect(exported.interventions).toEqual([]);
  });

  it("getStudentTasksAndSharedNotes strictly filters FacultyNote to SHARED_WITH_STUDENT only", async () => {
    mockStudentTaskFindMany.mockResolvedValueOnce([]);
    mockFacultyNoteFindMany.mockResolvedValueOnce([
      {
        id: "n-shared",
        title: "Keep attending labs",
        content: "Good improvement this week.",
        visibility: "SHARED_WITH_STUDENT",
        createdAt: new Date("2026-11-28T10:00:00Z"),
        subject: { code: "CS201", name: "Data Structures" },
        author: { name: "Prof. Rao", role: "TEACHER" },
      },
      {
        id: "n-private",
        title: "Internal concern",
        content: "Private observation",
        visibility: "MENTOR_AND_HOD",
        createdAt: new Date("2026-11-28T10:00:00Z"),
        subject: null,
        author: { name: "Prof. Rao", role: "TEACHER" },
      },
      {
        id: "n-faculty",
        title: "Faculty only",
        content: "Faculty note",
        visibility: "FACULTY_ONLY",
        createdAt: new Date("2026-11-28T10:00:00Z"),
        subject: null,
        author: { name: "Prof. Rao", role: "TEACHER" },
      },
    ]);

    const res = await getStudentTasksAndSharedNotes("student-1");
    expect(mockFacultyNoteFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { studentId: "student-1", visibility: "SHARED_WITH_STUDENT" },
      })
    );
    expect(res.sharedNotes).toHaveLength(1);
    expect(res.sharedNotes[0].id).toBe("n-shared");
  });
});
