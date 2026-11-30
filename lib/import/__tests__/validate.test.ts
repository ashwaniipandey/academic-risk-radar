import { describe, expect, it } from "vitest";
import { validateRows } from "@/lib/import/validate";

describe("lib/import/validate", () => {
  it("validates ACADEMIC_RECORDS bounds and submitted <= total", () => {
    const mapping = {
      studentEmail: "studentEmail",
      subjectCode: "subjectCode",
      period: "period",
      attendancePct: "attendancePct",
      internalMarks: "internalMarks",
      assignmentsSubmitted: "assignmentsSubmitted",
      assignmentsTotal: "assignmentsTotal",
    };

    const rows = [
      {
        studentEmail: "a@uni.edu",
        subjectCode: "CS101",
        period: "2026-03",
        attendancePct: "85",
        internalMarks: "72",
        assignmentsSubmitted: "4",
        assignmentsTotal: "5",
      },
      {
        studentEmail: "b@uni.edu",
        subjectCode: "CS101",
        period: "2026-03",
        attendancePct: "105", // invalid > 100
        internalMarks: "72",
        assignmentsSubmitted: "6", // invalid > total
        assignmentsTotal: "5",
      },
    ];

    const res = validateRows("ACADEMIC_RECORDS", rows, mapping);
    expect(res.valid).toHaveLength(1);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].row).toBe(3);
  });

  it("flags duplicate keys within the same file", () => {
    const mapping = { code: "code", name: "name", department: "department" };
    const rows = [
      { code: "CS101", name: "DSA", department: "CSE" },
      { code: "CS101", name: "DSA Duplicate", department: "CSE" },
    ];
    const res = validateRows("SUBJECTS", rows, mapping);
    expect(res.valid).toHaveLength(1);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].reason).toMatch(/Duplicate key/i);
  });
});
