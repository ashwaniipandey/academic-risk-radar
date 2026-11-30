import { z } from "zod";
import type { ImportType, RowError } from "@/lib/import/types";

export const studentRowSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  department: z.string().trim().min(1, "Department is required"),
  semester: z.string().trim().min(1, "Semester is required"),
  mentorEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid mentor email")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const subjectRowSchema = z.object({
  code: z.string().trim().min(1, "Subject code is required"),
  name: z.string().trim().min(1, "Subject name is required"),
  department: z.string().trim().min(1, "Department is required"),
});

export const enrollmentRowSchema = z.object({
  studentEmail: z.string().trim().toLowerCase().email("Invalid student email"),
  subjectCode: z.string().trim().min(1, "Subject code is required"),
  semester: z.string().trim().min(1, "Semester is required"),
});

export const academicRecordRowSchema = z
  .object({
    studentEmail: z.string().trim().toLowerCase().email("Invalid student email"),
    subjectCode: z.string().trim().min(1, "Subject code is required"),
    period: z.string().trim().min(1, "Period is required"),
    attendancePct: z.coerce
      .number()
      .min(0, "Attendance must be 0-100")
      .max(100, "Attendance must be 0-100"),
    internalMarks: z.coerce
      .number()
      .min(0, "Internal marks must be 0-100")
      .max(100, "Internal marks must be 0-100"),
    assignmentsSubmitted: z.coerce
      .number()
      .int("Submitted must be an integer")
      .min(0, "Submitted must be >= 0"),
    assignmentsTotal: z.coerce
      .number()
      .int("Total must be an integer")
      .min(0, "Total must be >= 0"),
  })
  .refine((d) => d.assignmentsSubmitted <= d.assignmentsTotal, {
    message: "assignmentsSubmitted cannot exceed assignmentsTotal",
    path: ["assignmentsSubmitted"],
  });

export const outcomeRowSchema = z.object({
  studentEmail: z.string().trim().toLowerCase().email("Invalid student email"),
  period: z.string().trim().min(1, "Period is required"),
  result: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.enum(["PASS", "FAIL", "DROPOUT"])),
});

export type ValidatedStudentRow = z.infer<typeof studentRowSchema>;
export type ValidatedSubjectRow = z.infer<typeof subjectRowSchema>;
export type ValidatedEnrollmentRow = z.infer<typeof enrollmentRowSchema>;
export type ValidatedAcademicRecordRow = z.infer<typeof academicRecordRowSchema>;
export type ValidatedOutcomeRow = z.infer<typeof outcomeRowSchema>;

export type ValidatedRowByType = {
  STUDENTS: ValidatedStudentRow;
  SUBJECTS: ValidatedSubjectRow;
  ENROLLMENTS: ValidatedEnrollmentRow;
  ACADEMIC_RECORDS: ValidatedAcademicRecordRow;
  OUTCOMES: ValidatedOutcomeRow;
};

const SCHEMAS: Record<ImportType, z.ZodTypeAny> = {
  STUDENTS: studentRowSchema,
  SUBJECTS: subjectRowSchema,
  ENROLLMENTS: enrollmentRowSchema,
  ACADEMIC_RECORDS: academicRecordRowSchema,
  OUTCOMES: outcomeRowSchema,
};

export function applyMapping(
  rawRow: Record<string, string>,
  mapping: Record<string, string>
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const [targetKey, sourceCol] of Object.entries(mapping)) {
    if (sourceCol) {
      mapped[targetKey] = rawRow[sourceCol] ?? "";
    }
  }
  return mapped;
}

export function getRowUniqueKey(type: ImportType, row: Record<string, unknown>): string {
  switch (type) {
    case "STUDENTS":
      return String(row.email ?? "").toLowerCase();
    case "SUBJECTS":
      return String(row.code ?? "").toUpperCase();
    case "ENROLLMENTS":
      return `${String(row.studentEmail ?? "").toLowerCase()}|${String(row.subjectCode ?? "").toUpperCase()}|${String(row.semester ?? "")}`;
    case "ACADEMIC_RECORDS":
      return `${String(row.studentEmail ?? "").toLowerCase()}|${String(row.subjectCode ?? "").toUpperCase()}|${String(row.period ?? "")}`;
    case "OUTCOMES":
      return `${String(row.studentEmail ?? "").toLowerCase()}|${String(row.period ?? "")}`;
  }
}

export function validateRows<T extends ImportType>(
  type: T,
  rawRows: Record<string, string>[],
  mapping: Record<string, string>
): {
  valid: Array<{ rowNumber: number; data: ValidatedRowByType[T]; key: string }>;
  errors: RowError[];
  rowResults: Array<{
    rowNumber: number;
    mapped: Record<string, string>;
    validData?: ValidatedRowByType[T];
    key?: string;
    error?: string;
  }>;
} {
  const schema = SCHEMAS[type];
  const seenKeys = new Set<string>();
  const valid: Array<{ rowNumber: number; data: ValidatedRowByType[T]; key: string }> = [];
  const errors: RowError[] = [];
  const rowResults: Array<{
    rowNumber: number;
    mapped: Record<string, string>;
    validData?: ValidatedRowByType[T];
    key?: string;
    error?: string;
  }> = [];

  rawRows.forEach((rawRow, idx) => {
    const rowNumber = idx + 2; // 1-indexed header + row
    const mapped = applyMapping(rawRow, mapping);
    const parsed = schema.safeParse(mapped);

    if (!parsed.success) {
      const reason = parsed.error.issues
        .map((i) => `${i.path.join(".") || "row"}: ${i.message}`)
        .join("; ");
      errors.push({ row: rowNumber, reason });
      rowResults.push({ rowNumber, mapped, error: reason });
      return;
    }

    const key = getRowUniqueKey(type, parsed.data as Record<string, unknown>);
    if (seenKeys.has(key)) {
      const reason = `Duplicate key in file: ${key}`;
      errors.push({ row: rowNumber, reason });
      rowResults.push({ rowNumber, mapped, error: reason });
      return;
    }

    seenKeys.add(key);
    const data = parsed.data as ValidatedRowByType[T];
    valid.push({ rowNumber, data, key });
    rowResults.push({ rowNumber, mapped, validData: data, key });
  });

  return { valid, errors, rowResults };
}
