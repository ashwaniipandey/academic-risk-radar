import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { StudentFullProfile } from "@/lib/students/full-profile";
import { filterNotesForRole } from "@/lib/students/note-visibility";
import { buildStudentProfilePdf, toWinAnsiSafe } from "@/lib/students/profile-pdf";

function extractPdfText(pdfBytes: Uint8Array): string {
  const buf = Buffer.from(pdfBytes);
  const latin = buf.toString("latin1");
  const chunks: string[] = [latin];
  let idx = 0;
  while (true) {
    const start = buf.indexOf("stream\n", idx);
    if (start === -1) break;
    const dataStart = start + "stream\n".length;
    const end = buf.indexOf("\nendstream", dataStart);
    if (end === -1) break;
    try {
      const inflated = inflateSync(buf.subarray(dataStart, end)).toString("latin1");
      chunks.push(inflated);
      for (const m of inflated.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)) {
        chunks.push(Buffer.from(m[1], "hex").toString("latin1"));
      }
    } catch {
      // Non-deflated stream; raw latin chunk already captures it
    }
    idx = end + 10;
  }
  return chunks.join("\n");
}

const SAMPLE_PROFILE: StudentFullProfile = {
  student: {
    id: "stu-1",
    name: "Aarav Sharma",
    email: "aarav@university.edu",
    department: "CSE",
    active: true,
    source: "DEMO",
    createdAt: "2026-08-01T00:00:00.000Z",
    mentor: { id: "m1", name: "Dr. Rajan", email: "rajan@university.edu" },
  },
  studentProfile: {
    regNo: "2026CSE001",
    section: "K24CS-A",
    batch: "2024-2028",
    currentSemester: "Sem 4",
    cgpa: 8.42,
    residenceType: "HOSTELLER",
    hostelName: "BH-4",
    roomNumber: "412",
    phone: "+91-9000000001",
    guardianName: "Rajesh Sharma",
    guardianPhone: "+91-9000000002",
    updatedAt: "2026-11-29T00:00:00.000Z",
  },
  semesterResults: [
    {
      id: "sr-1",
      semester: "2025-S1",
      tgpa: 8.1,
      creditsEarned: 22,
      backlogs: 0,
      source: "DEMO",
    },
  ],
  enrollments: [
    {
      id: "enr-1",
      semester: "Sem 4",
      subjectId: "sub-1",
      subjectCode: "CS101",
      subjectName: "Data Structures",
    },
  ],
  academicRecords: [
    {
      id: "rec-1",
      subjectId: "sub-1",
      subjectCode: "CS101",
      subjectName: "Data Structures",
      period: "2026-11",
      attendancePct: 75,
      lecturesHeld: 40,
      lecturesAttended: 30,
      internalMarks: 78,
      maxMarks: 100,
      grade: "A",
      assignmentsSubmitted: 4,
      assignmentsTotal: 5,
    },
  ],
  riskHistory: [
    {
      id: "rs-1",
      score: 42,
      level: "MEDIUM",
      reasons: ["Attendance near 75% threshold"],
      modelVersion: "1",
      createdAt: "2026-11-29T00:00:00.000Z",
    },
  ],
  latestRisk: {
    id: "rs-1",
    score: 42,
    level: "MEDIUM",
    reasons: ["Attendance near 75% threshold"],
    modelVersion: "1",
    createdAt: "2026-11-29T00:00:00.000Z",
  },
  targetAttendancePct: 75,
  passMarksPct: 40,
  overallAttendance: {
    totalSubjects: 1,
    totalLecturesHeld: 40,
    totalLecturesAttended: 30,
    exactSubjectCount: 1,
    overallAttendancePct: 75,
    isExact: true,
    band: "SAFE",
    neededForTarget: 0,
    canMiss: 0,
    subjectsBelowTargetCount: 0,
    bySubject: [],
  },
  disciplineRecords: [
    {
      id: "disc-1",
      category: "UMC",
      severity: "HIGH",
      title: "Midterm Exam Paper Incident",
      description: "Found carrying unauthorized formula sheet during midterm.",
      actionTaken: "Referred to UMC committee",
      status: "ACTIVE",
      incidentDate: "2026-11-10T00:00:00.000Z",
      createdAt: "2026-11-10T00:00:00.000Z",
      reportedById: "t1",
      reportedByName: "Prof. Kapoor",
      reportedByRole: "TEACHER",
    },
  ],
  studentTasks: [
    {
      id: "task-1",
      title: "Submit lab remediation worksheet",
      description: null,
      dueDate: "2026-12-05T00:00:00.000Z",
      status: "PENDING",
      assignedById: "m1",
      assignedByName: "Dr. Rajan",
      assignedByRole: "MENTOR",
      subjectCode: "CS101",
      subjectName: "Data Structures",
    },
  ],
  facultyNotes: [
    {
      id: "note-1",
      title: "Private Staff Observation",
      content: "SECRET_FACULTY_ONLY_TEXT",
      visibility: "FACULTY_ONLY",
      authorId: "t1",
      authorName: "Prof. Kapoor",
      authorRole: "TEACHER",
      subjectCode: "CS101",
      subjectName: "Data Structures",
      createdAt: "2026-11-20T00:00:00.000Z",
    },
    {
      id: "note-2",
      title: "Escalation Context",
      content: "SECRET_MENTOR_HOD_TEXT",
      visibility: "MENTOR_AND_HOD",
      authorId: "m1",
      authorName: "Dr. Rajan",
      authorRole: "MENTOR",
      subjectCode: null,
      subjectName: null,
      createdAt: "2026-11-21T00:00:00.000Z",
    },
    {
      id: "note-3",
      title: "Study Plan Feedback",
      content: "VISIBLE_SHARED_NOTE_TEXT",
      visibility: "SHARED_WITH_STUDENT",
      authorId: "m1",
      authorName: "Dr. Rajan",
      authorRole: "MENTOR",
      subjectCode: "CS101",
      subjectName: "Data Structures",
      createdAt: "2026-11-22T00:00:00.000Z",
    },
  ],
};

describe("filterNotesForRole", () => {
  it("blocks FACULTY_ONLY and MENTOR_AND_HOD notes when role is STUDENT", () => {
    const visible = filterNotesForRole(
      SAMPLE_PROFILE.facultyNotes,
      "STUDENT",
      "stu-1"
    );
    expect(visible).toHaveLength(1);
    expect(visible[0].id).toBe("note-3");
    expect(visible.some((n) => n.content.includes("SECRET_"))).toBe(false);
  });

  it("scopes TEACHER notes to FACULTY_ONLY, SHARED_WITH_STUDENT, and self-authored", () => {
    const visible = filterNotesForRole(
      SAMPLE_PROFILE.facultyNotes,
      "TEACHER",
      "t1"
    );
    expect(visible.map((n) => n.id)).toEqual(["note-1", "note-3"]);
  });

  it("allows MENTOR, HOD, and ADMIN to view all note visibility levels", () => {
    for (const role of ["MENTOR", "HOD", "ADMIN"] as const) {
      expect(
        filterNotesForRole(SAMPLE_PROFILE.facultyNotes, role, "other-id")
      ).toHaveLength(3);
    }
  });
});

describe("buildStudentProfilePdf", () => {
  it("generates a valid %PDF- with profile/CGPA/hostel/UMC details and never leaks staff notes to STUDENT", async () => {
    const bytes = await buildStudentProfilePdf(SAMPLE_PROFILE, {
      viewerRole: "STUDENT",
      viewerId: "stu-1",
    });

    expect(bytes.length).toBeGreaterThan(500);
    expect(Buffer.from(bytes.slice(0, 5)).toString("ascii")).toBe("%PDF-");

    const text = extractPdfText(bytes);
    expect(text).toContain("Aarav Sharma");
    expect(text).toContain("2026CSE001");
    expect(text).toContain("8.42");
    expect(text).toContain("BH-4");
    expect(text).toContain("Midterm Exam Paper Incident");
    expect(text).toContain("VISIBLE_SHARED_NOTE_TEXT");
    expect(text).not.toContain("SECRET_FACULTY_ONLY_TEXT");
    expect(text).not.toContain("SECRET_MENTOR_HOD_TEXT");
  });

  it("sanitizes Unicode symbols cleanly for WinAnsi PDF fonts", () => {
    const sanitized = toWinAnsiSafe("Summary — 75% · Attendance ≥ 75% → Keep going");
    expect(sanitized).toBe("Summary - 75% | Attendance >= 75% -> Keep going");
  });
});
