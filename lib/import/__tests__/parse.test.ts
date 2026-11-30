import { describe, expect, it } from "vitest";
import { autoGuessMapping, parseCsvString } from "@/lib/import/parse";

describe("lib/import/parse", () => {
  it("parses CSV headers and trims cell values", () => {
    const csv = " name , email , department , semester \n Aarav , aarav@uni.edu , CSE , 2026-S1 \n";
    const parsed = parseCsvString(csv);
    expect(parsed.headers).toEqual(["name", "email", "department", "semester"]);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]).toEqual({
      name: "Aarav",
      email: "aarav@uni.edu",
      department: "CSE",
      semester: "2026-S1",
    });
  });

  it("auto-guesses column mappings from header aliases", () => {
    const mapping = autoGuessMapping("ACADEMIC_RECORDS", [
      "student_email",
      "subject_code",
      "period",
      "attendance",
      "internal_marks",
      "submitted",
      "total",
    ]);
    expect(mapping).toEqual({
      studentEmail: "student_email",
      subjectCode: "subject_code",
      period: "period",
      attendancePct: "attendance",
      internalMarks: "internal_marks",
      assignmentsSubmitted: "submitted",
      assignmentsTotal: "total",
    });
  });
});
