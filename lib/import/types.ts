import type { DataSource } from "@prisma/client";

export type ImportType =
  | "STUDENTS"
  | "SUBJECTS"
  | "ENROLLMENTS"
  | "ACADEMIC_RECORDS"
  | "OUTCOMES";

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
    { key: "attendancePct", label: "Attendance %", required: true, aliases: ["attendancepct", "attendance_pct", "attendance", "attendance %"] },
    { key: "internalMarks", label: "Internal Marks", required: true, aliases: ["internalmarks", "internal_marks", "marks", "internal marks"] },
    { key: "assignmentsSubmitted", label: "Assignments Submitted", required: true, aliases: ["assignmentssubmitted", "assignments_submitted", "submitted"] },
    { key: "assignmentsTotal", label: "Assignments Total", required: true, aliases: ["assignmentstotal", "assignments_total", "total"] },
  ],
  OUTCOMES: [
    { key: "studentEmail", label: "Student Email", required: true, aliases: ["studentemail", "student_email", "student email", "email"] },
    { key: "period", label: "Period (e.g. 2026-05)", required: true, aliases: ["period", "term", "month"] },
    { key: "result", label: "Result (PASS|FAIL|DROPOUT)", required: true, aliases: ["result", "outcome", "status"] },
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
