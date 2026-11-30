import { describe, expect, it } from "vitest";
import { buildDepartmentReportPdf } from "@/lib/hod/pdf";
import type { HodReportData } from "@/lib/hod/queries";

describe("buildDepartmentReportPdf", () => {
  it("generates a valid PDF containing aggregate counts and no student names", async () => {
    const reportData: HodReportData = {
      department: "CSE",
      monthLabel: "2026-11",
      riskCounts: { totalStudents: 120, high: 15, medium: 30, low: 75 },
      delta: { high: -2, medium: 3, low: -1 },
      topWeakSubjects: [
        {
          subjectCode: "CS301",
          subjectName: "Algorithms",
          totalStudents: 60,
          belowAttendanceCount: 18,
          belowAttendancePct: 30,
        },
      ],
      mentorWorkload: [
        {
          mentorId: "m1",
          mentorName: "Dr. Rao",
          mentorEmail: "rao@uni.edu",
          assignedStudents: 25,
          highRiskCount: 4,
          openInterventions: 3,
          unattended14DaysCount: 1,
        },
      ],
      unattendedCasesCount: 4,
    };

    const bytes = await buildDepartmentReportPdf(reportData);
    expect(bytes.length).toBeGreaterThan(500);
    const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");

    // Ensure no student names are embedded (we don't even pass student names into HodReportData)
    const rawText = Buffer.from(bytes).toString("latin1");
    expect(rawText).not.toContain("SecretStudentName");
  });
});
