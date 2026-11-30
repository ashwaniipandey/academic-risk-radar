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
      "studentEmail,subjectCode,period,lecturesHeld,lecturesAttended,attendancePct,internalMarks,maxMarks,grade,assignmentsSubmitted,assignmentsTotal",
      "aarav.sharma@university.edu,CS101,2026-03,40,34,,76,100,A,4,5",
      "priya.nair@university.edu,EC201,2026-03,40,25,,54,100,B,2,5",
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
  STUDENT_PROFILES: {
    filename: "sample-student-profiles.csv",
    csv: [
      "studentEmail,regNo,section,batch,currentSemester,cgpa,residenceType,hostelName,roomNumber,phone,guardianName,guardianPhone",
      "aarav.sharma@university.edu,2026CSE001,K24CS-A,2024-2028,Sem 4,8.25,HOSTELLER,BH-4,412,+91-9000000001,Rajesh Sharma,+91-9000000002",
      "priya.nair@university.edu,2026ECE014,K24EC-B,2024-2028,Sem 4,7.40,DAY_SCHOLAR,,,+91-9000000003,Meera Nair,+91-9000000004",
    ].join("\n"),
  },
  SEMESTER_RESULTS: {
    filename: "sample-semester-results.csv",
    csv: [
      "studentEmail,semester,tgpa,creditsEarned,backlogs",
      "aarav.sharma@university.edu,2025-S1,8.10,22,0",
      "priya.nair@university.edu,2025-S1,6.45,18,1",
    ].join("\n"),
  },
};
