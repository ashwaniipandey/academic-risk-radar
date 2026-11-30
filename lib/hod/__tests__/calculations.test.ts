import { describe, expect, it } from "vitest";
import {
  computeAttendanceHeatmap,
  computeMonthOverMonthCounts,
  isUnattended14Days,
} from "@/lib/hod/calculations";

describe("computeMonthOverMonthCounts", () => {
  it("computes current counts vs latest score before start of this month", () => {
    const startOfMonth = new Date("2026-11-01T00:00:00Z");
    const students = [
      {
        id: "s1",
        riskScores: [
          { level: "HIGH" as const, createdAt: new Date("2026-11-10T10:00:00Z") },
          { level: "MEDIUM" as const, createdAt: new Date("2026-10-20T10:00:00Z") },
        ],
      },
      {
        id: "s2",
        riskScores: [
          { level: "LOW" as const, createdAt: new Date("2026-11-12T10:00:00Z") },
          { level: "HIGH" as const, createdAt: new Date("2026-10-15T10:00:00Z") },
        ],
      },
      {
        id: "s3",
        riskScores: [
          { level: "HIGH" as const, createdAt: new Date("2026-11-05T10:00:00Z") },
        ],
      },
    ];

    const res = computeMonthOverMonthCounts(students, startOfMonth);
    expect(res.current).toEqual({ totalStudents: 3, high: 2, medium: 0, low: 1 });
    expect(res.previous).toEqual({ high: 1, medium: 1, low: 0 });
    expect(res.delta).toEqual({ high: 1, medium: -1, low: 1 });
  });
});

describe("isUnattended14Days", () => {
  const now = new Date("2026-11-29T12:00:00Z");

  it("returns true for HIGH risk with no intervention", () => {
    expect(isUnattended14Days("HIGH", null, now)).toBe(true);
  });

  it("returns true for HIGH risk with last intervention > 14 days ago", () => {
    const old = new Date("2026-11-10T12:00:00Z"); // 19 days ago
    expect(isUnattended14Days("HIGH", old, now)).toBe(true);
  });

  it("returns false for HIGH risk with intervention within 14 days", () => {
    const recent = new Date("2026-11-20T12:00:00Z"); // 9 days ago
    expect(isUnattended14Days("HIGH", recent, now)).toBe(false);
  });

  it("returns false for MEDIUM or LOW risk even with no intervention", () => {
    expect(isUnattended14Days("MEDIUM", null, now)).toBe(false);
    expect(isUnattended14Days("LOW", null, now)).toBe(false);
  });
});

describe("computeAttendanceHeatmap", () => {
  it("computes percentage of students below threshold per semester x subject cell", () => {
    const enrollments = [
      {
        semester: "Sem 3",
        studentId: "s1",
        studentName: "Alice",
        subjectId: "sub1",
        subjectCode: "CS301",
        subjectName: "Algorithms",
      },
      {
        semester: "Sem 3",
        studentId: "s2",
        studentName: "Bob",
        subjectId: "sub1",
        subjectCode: "CS301",
        subjectName: "Algorithms",
      },
      {
        semester: "Sem 3",
        studentId: "s3",
        studentName: "Charlie",
        subjectId: "sub1",
        subjectCode: "CS301",
        subjectName: "Algorithms",
      },
      {
        semester: "Sem 3",
        studentId: "s4",
        studentName: "Diana",
        subjectId: "sub1",
        subjectCode: "CS301",
        subjectName: "Algorithms",
      },
    ];

    const latestAttendance = new Map<string, number>([
      ["s1::sub1", 60],
      ["s2::sub1", 82],
      ["s3::sub1", 70],
      ["s4::sub1", 90],
    ]);

    const heatmap = computeAttendanceHeatmap(enrollments, latestAttendance, 75);
    const cell = heatmap.cells["Sem 3::sub1"];
    expect(cell.totalStudents).toBe(4);
    expect(cell.belowCount).toBe(2);
    expect(cell.belowPct).toBe(50);
    expect(cell.belowStudents.map((s) => s.name)).toEqual(["Alice", "Charlie"]);
  });
});
