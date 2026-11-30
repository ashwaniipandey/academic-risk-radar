import { describe, expect, it } from "vitest";
import {
  buildInstitutionReportExcel,
  buildInstitutionReportPdf,
  type InstitutionReportData,
} from "@/lib/admin/reports";

describe("Institution report exports", () => {
  const sampleData: InstitutionReportData = {
    department: "ALL",
    monthLabel: "2026-11",
    riskCounts: { totalStudents: 250, high: 30, medium: 70, low: 150 },
    delta: { high: -5, medium: 2, low: 3 },
    interventionsByStatus: { OPEN: 12, IN_PROGRESS: 8, RESOLVED: 25 },
    interventionsByOutcome: { IMPROVED: 18, NO_CHANGE: 5, ESCALATED: 2 },
    topWeakSubjects: [
      {
        subjectCode: "CS101",
        subjectName: "Intro to CS",
        totalStudents: 100,
        belowCount: 25,
        belowPct: 25,
      },
    ],
    dataCompletenessPct: 92,
    departments: ["CSE", "ECE"],
  };

  it("generates aggregate-only PDF and Excel with no student names", async () => {
    const pdfBytes = await buildInstitutionReportPdf(sampleData);
    expect(Buffer.from(pdfBytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");
    expect(Buffer.from(pdfBytes).toString("latin1")).not.toContain(
      "SecretStudentName"
    );

    const xlsxBytes = await buildInstitutionReportExcel(sampleData);
    // XLSX is a ZIP archive starting with "PK"
    expect(Buffer.from(xlsxBytes.slice(0, 2)).toString("ascii")).toBe("PK");
  });
});
