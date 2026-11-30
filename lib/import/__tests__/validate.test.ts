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

  it("auto-computes attendancePct from lecturesHeld/Attended and rejects attended > held", () => {
    const mapping = {
      studentEmail: "studentEmail",
      subjectCode: "subjectCode",
      period: "period",
      lecturesHeld: "lecturesHeld",
      lecturesAttended: "lecturesAttended",
      attendancePct: "attendancePct",
      internalMarks: "internalMarks",
      maxMarks: "maxMarks",
      grade: "grade",
      assignmentsSubmitted: "assignmentsSubmitted",
      assignmentsTotal: "assignmentsTotal",
    };

    const rows = [
      {
        studentEmail: "a@uni.edu",
        subjectCode: "CS101",
        period: "2026-03",
        lecturesHeld: "40",
        lecturesAttended: "30",
        attendancePct: "", // omitted -> auto 75
        internalMarks: "78",
        maxMarks: "", // omitted -> default 100
        grade: "a+",
        assignmentsSubmitted: "4",
        assignmentsTotal: "5",
      },
      {
        studentEmail: "b@uni.edu",
        subjectCode: "CS101",
        period: "2026-03",
        lecturesHeld: "20",
        lecturesAttended: "25", // invalid > held
        attendancePct: "",
        internalMarks: "60",
        maxMarks: "100",
        grade: "B",
        assignmentsSubmitted: "2",
        assignmentsTotal: "5",
      },
    ];

    const res = validateRows("ACADEMIC_RECORDS", rows, mapping);
    expect(res.valid).toHaveLength(1);
    expect(res.valid[0].data.attendancePct).toBe(75);
    expect(res.valid[0].data.lecturesHeld).toBe(40);
    expect(res.valid[0].data.lecturesAttended).toBe(30);
    expect(res.valid[0].data.maxMarks).toBe(100);
    expect(res.valid[0].data.grade).toBe("A+");
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].row).toBe(3);
    expect(res.errors[0].reason).toMatch(/lecturesAttended cannot exceed lecturesHeld/i);
  });

  it("validates STUDENT_PROFILES residence aliases and CGPA bounds", () => {
    const mapping = {
      studentEmail: "studentEmail",
      regNo: "regNo",
      cgpa: "cgpa",
      residenceType: "residenceType",
    };

    const rows = [
      {
        studentEmail: "a@uni.edu",
        regNo: "2026CSE001",
        cgpa: "8.5",
        residenceType: "Hostel",
      },
      {
        studentEmail: "b@uni.edu",
        regNo: "2026CSE002",
        cgpa: "7.2",
        residenceType: "outsider",
      },
      {
        studentEmail: "c@uni.edu",
        regNo: "2026CSE003",
        cgpa: "10.5", // invalid > 10
        residenceType: "Day Scholar",
      },
    ];

    const res = validateRows("STUDENT_PROFILES", rows, mapping);
    expect(res.valid).toHaveLength(2);
    expect(res.valid[0].data.residenceType).toBe("HOSTELLER");
    expect(res.valid[1].data.residenceType).toBe("DAY_SCHOLAR");
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].row).toBe(4);
  });

  it("validates SEMESTER_RESULTS tgpa bounds and defaults backlogs to 0", () => {
    const mapping = {
      studentEmail: "studentEmail",
      semester: "semester",
      tgpa: "tgpa",
      creditsEarned: "creditsEarned",
      backlogs: "backlogs",
    };

    const rows = [
      {
        studentEmail: "a@uni.edu",
        semester: "2025-S1",
        tgpa: "8.2",
        creditsEarned: "22",
        backlogs: "",
      },
      {
        studentEmail: "b@uni.edu",
        semester: "2025-S1",
        tgpa: "11.0", // invalid > 10
        creditsEarned: "20",
        backlogs: "1",
      },
    ];

    const res = validateRows("SEMESTER_RESULTS", rows, mapping);
    expect(res.valid).toHaveLength(1);
    expect(res.valid[0].data.backlogs).toBe(0);
    expect(res.valid[0].data.creditsEarned).toBe(22);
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
