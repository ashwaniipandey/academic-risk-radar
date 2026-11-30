import type { DataSource } from "@prisma/client";

export type ImportType =
  | "STUDENTS"
  | "SUBJECTS"
  | "ENROLLMENTS"
  | "ACADEMIC_RECORDS"
  | "OUTCOMES"
  | "STUDENT_PROFILES"
  | "SEMESTER_RESULTS";

export interface FieldDef {
  key: string;
  label: string;
  required: boolean;
  aliases: string[];
}

export const IMPORT_FIELDS: Record<ImportType, FieldDef[]> = {
  STUDENTS: [
    { key: "name", label: "Student Name", required: true, aliases: ["name", "student_name", "full_name", "student name"] },
    { key: "email", label: "Email", required: true, aliases: ["email", "student_email", "e-mail"] },
    { key: "department", label: "Department", required: true, aliases: ["department", "dept"] },
    { key: "semester", label: "Semester", required: true, aliases: ["semester", "sem"] },
    { key: "mentorEmail", label: "Mentor Email (Optional)", required: false, aliases: ["mentoremail", "mentor_email", "mentor email", "mentor"] },
  ],
  SUBJECTS: [
    { key: "code", label: "Subject Code", required: true, aliases: ["code", "subject_code", "subject code", "course_code"] },
    { key: "name", label: "Subject Name", required: true, aliases: ["name", "subject_name", "subject name", "title"] },
    { key: "department", label: "Department", required: true, aliases: ["department", "dept"] },
  ],
  ENROLLMENTS: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "subjectCode", label: "Subject Code", required: true, aliases: ["subjectcode", "subject_code", "subject code", "code"] },
    { key: "semester", label: "Semester", required: true, aliases: ["semester", "sem"] },
  ],
  ACADEMIC_RECORDS: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "subjectCode", label: "Subject Code", required: true, aliases: ["subjectcode", "subject_code", "subject code", "code"] },
    { key: "period", label: "Period (e.g. 2026-03)", required: true, aliases: ["period", "term", "month"] },
    { key: "lecturesHeld", label: "Lectures Held", required: false, aliases: ["lecturesheld", "lectures_held", "lectures held", "classes_held", "classes held"] },
    { key: "lecturesAttended", label: "Lectures Attended", required: false, aliases: ["lecturesattended", "lectures_attended", "lectures attended", "classes_attended", "classes attended"] },
    { key: "attendancePct", label: "Attendance %", required: false, aliases: ["attendancepct", "attendance_pct", "attendance", "attendance %"] },
    { key: "internalMarks", label: "Internal Marks", required: true, aliases: ["internalmarks", "internal_marks", "marks", "internal marks"] },
    { key: "maxMarks", label: "Max Marks", required: false, aliases: ["maxmarks", "max_marks", "max marks"] },
    { key: "grade", label: "Grade", required: false, aliases: ["grade", "letter_grade", "letter grade"] },
    { key: "assignmentsSubmitted", label: "Assignments Submitted", required: true, aliases: ["assignmentssubmitted", "assignments_submitted", "submitted"] },
    { key: "assignmentsTotal", label: "Assignments Total", required: true, aliases: ["assignmentstotal", "assignments_total", "total"] },
  ],
  OUTCOMES: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "period", label: "Period (e.g. 2026-05)", required: true, aliases: ["period", "term", "month"] },
    { key: "result", label: "Result (PASS|FAIL|DROPOUT)", required: true, aliases: ["result", "outcome", "status"] },
  ],
  STUDENT_PROFILES: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "regNo", label: "Reg. Number", required: false, aliases: ["regno", "reg_no", "reg no", "registration_no", "roll_no", "rollno"] },
    { key: "section", label: "Section", required: false, aliases: ["section", "sec"] },
    { key: "batch", label: "Batch", required: false, aliases: ["batch", "cohort", "year"] },
    { key: "currentSemester", label: "Current Semester", required: false, aliases: ["currentsemester", "current_semester", "semester", "sem"] },
    { key: "cgpa", label: "CGPA (0-10)", required: false, aliases: ["cgpa", "gpa"] },
    { key: "residenceType", label: "Residence Type", required: false, aliases: ["residencetype", "residence_type", "residence", "hostel_status"] },
    { key: "hostelName", label: "Hostel Name", required: false, aliases: ["hostelname", "hostel_name", "hostel"] },
    { key: "roomNumber", label: "Room Number", required: false, aliases: ["roomnumber", "room_number", "room"] },
    { key: "phone", label: "Student Phone", required: false, aliases: ["phone", "mobile", "student_phone"] },
    { key: "guardianName", label: "Guardian Name", required: false, aliases: ["guardianname", "guardian_name", "parent_name"] },
    { key: "guardianPhone", label: "Guardian Phone", required: false, aliases: ["guardianphone", "guardian_phone", "parent_phone"] },
  ],
  SEMESTER_RESULTS: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "semester", label: "Semester", required: true, aliases: ["semester", "sem", "term"] },
    { key: "tgpa", label: "TGPA (0-10)", required: true, aliases: ["tgpa", "sgpa", "gpa"] },
    { key: "creditsEarned", label: "Credits Earned", required: false, aliases: ["creditsearned", "credits_earned", "credits"] },
    { key: "backlogs", label: "Backlogs", required: false, aliases: ["backlogs", "arrears", "backlog_count"] },
  ],
};

export interface ParsedTable {
  headers: string[];
  rows: Record<string, string>[];
}

export interface RowError {
  row: number;
  reason: string;
}

export interface MappingTemplate {
  name: string;
  type: ImportType;
  mapping: Record<string, string>;
}

export interface DryRunPreview {
  totalRows: number;
  newCount: number;
  updatedCount: number;
  invalidCount: number;
  errors: RowError[];
  previewRows: Array<{
    rowNumber: number;
    status: "NEW" | "UPDATE" | "INVALID";
    data: Record<string, string>;
    error?: string;
  }>;
}

export const DATA_SOURCES: DataSource[] = ["DEMO", "UCI", "LPU"];
export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
