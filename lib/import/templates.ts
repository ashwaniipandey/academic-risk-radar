import type { ImportType } from "@/lib/import/types";

export const SAMPLE_TEMPLATES: Record<ImportType, { filename: string; csv: string }> = {
  STUDENTS: {
    filename: "sample-students.csv",
    csv: [
      "name,email,department,semester,mentorEmail",
      "Aarav Sharma,aarav.sharma@university.edu,CSE,2026-S1,mentor.cse@university.edu",
      "Priya Nair,priya.nair@university.edu,ECE,2026-S1,",
    ].join("\n"),
  },
  SUBJECTS: {
    filename: "sample-subjects.csv",
    csv: [
      "code,name,department",
      "CS101,Data Structures,CSE",
      "EC201,Digital Logic,ECE",
    ].join("\n"),
  },
  ENROLLMENTS: {
    filename: "sample-enrollments.csv",
    csv: [
      "studentEmail,subjectCode,semester",
      "aarav.sharma@university.edu,CS101,2026-S1",
      "priya.nair@university.edu,EC201,2026-S1",
    ].join("\n"),
  },
  ACADEMIC_RECORDS: {
    filename: "sample-academic-records.csv",
    csv: [
      "studentEmail,subjectCode,period,attendancePct,internalMarks,assignmentsSubmitted,assignmentsTotal",
      "aarav.sharma@university.edu,CS101,2026-03,84.5,76,4,5",
      "priya.nair@university.edu,EC201,2026-03,62.0,54,2,5",
    ].join("\n"),
  },
  OUTCOMES: {
    filename: "sample-outcomes.csv",
    csv: [
      "studentEmail,period,result",
      "aarav.sharma@university.edu,2026-05,PASS",
      "priya.nair@university.edu,2026-05,FAIL",
    ].join("\n"),
  },
};
