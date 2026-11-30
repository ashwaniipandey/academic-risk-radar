import { z } from "zod";
import type { ImportType, RowError } from "@/lib/import/types";

function optionalString() {
  return z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().optional()
  );
}

function emptyToUndefined(v: unknown): unknown {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "string" && v.trim() === "") return undefined;
  return v;
}

function optionalInt(minVal: number, intMsg: string, minMsg: string) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce.number().int(intMsg).min(minVal, minMsg).optional()
  );
}

function optionalFloat(minVal: number, maxVal: number, rangeMsg: string) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(minVal, rangeMsg).max(maxVal, rangeMsg).optional()
  );
}

function optionalPositiveFloat(msg: string) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce.number().positive(msg).optional()
  );
}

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
    lecturesHeld: optionalInt(0, "Lectures held must be an integer", "Lectures held must be >= 0"),
    lecturesAttended: optionalInt(0, "Lectures attended must be an integer", "Lectures attended must be >= 0"),
    attendancePct: optionalFloat(0, 100, "Attendance must be 0-100"),
    internalMarks: z.coerce
      .number()
      .min(0, "Internal marks must be 0-100")
      .max(100, "Internal marks must be 0-100"),
    maxMarks: optionalPositiveFloat("Max marks must be > 0"),
    grade: optionalString(),
    assignmentsSubmitted: z.coerce
      .number()
      .int("Submitted must be an integer")
      .min(0, "Submitted must be >= 0"),
    assignmentsTotal: z.coerce
      .number()
      .int("Total must be an integer")
      .min(0, "Total must be >= 0"),
  })
  .superRefine((d, ctx) => {
    if (d.assignmentsSubmitted > d.assignmentsTotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "assignmentsSubmitted cannot exceed assignmentsTotal",
        path: ["assignmentsSubmitted"],
      });
    }
    if (d.lecturesAttended !== undefined && d.lecturesHeld === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "lecturesHeld is required when lecturesAttended is provided",
        path: ["lecturesHeld"],
      });
    }
    if (
      d.lecturesHeld !== undefined &&
      d.lecturesAttended !== undefined &&
      d.lecturesAttended > d.lecturesHeld
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "lecturesAttended cannot exceed lecturesHeld",
        path: ["lecturesAttended"],
      });
    }
    const canComputeFromLectures =
      d.lecturesHeld !== undefined && d.lecturesHeld > 0 && d.lecturesAttended !== undefined;
    if (!canComputeFromLectures && d.attendancePct === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Attendance must be 0-100 when lecture counts are omitted",
        path: ["attendancePct"],
      });
    }
  })
  .transform((d) => {
    const computedPct =
      d.lecturesHeld !== undefined &&
      d.lecturesHeld > 0 &&
      d.lecturesAttended !== undefined
        ? Math.round((d.lecturesAttended / d.lecturesHeld) * 1000) / 10
        : (d.attendancePct as number);

    return {
      studentEmail: d.studentEmail,
      subjectCode: d.subjectCode,
      period: d.period,
      lecturesHeld: d.lecturesHeld,
      lecturesAttended: d.lecturesAttended,
      attendancePct: computedPct,
      internalMarks: d.internalMarks,
      maxMarks: d.maxMarks ?? 100,
      grade: d.grade ? d.grade.toUpperCase() : undefined,
      assignmentsSubmitted: d.assignmentsSubmitted,
      assignmentsTotal: d.assignmentsTotal,
    };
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

function normalizeResidenceType(raw: unknown): "HOSTELLER" | "DAY_SCHOLAR" | undefined | "__INVALID__" {
  if (raw === undefined || raw === null) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;
  const norm = trimmed.toUpperCase().replace(/[\s-]+/g, "_");
  if (["HOSTELLER", "HOSTEL", "HOSTELER", "RESIDENT", "ON_CAMPUS"].includes(norm)) {
    return "HOSTELLER";
  }
  if (["DAY_SCHOLAR", "DAYSCHOLAR", "OUTSIDER", "COMMUTER", "LOCAL"].includes(norm)) {
    return "DAY_SCHOLAR";
  }
  return "__INVALID__";
}

export const studentProfileRowSchema = z
  .object({
    studentEmail: z.string().trim().toLowerCase().email("Invalid student email"),
    regNo: optionalString(),
    section: optionalString(),
    batch: optionalString(),
    currentSemester: optionalString(),
    cgpa: optionalFloat(0, 10, "CGPA must be 0-10"),
    residenceType: z
      .any()
      .transform(normalizeResidenceType)
      .refine((v) => v !== "__INVALID__", {
        message: "Residence type must be HOSTELLER or DAY_SCHOLAR",
      }),
    hostelName: optionalString(),
    roomNumber: optionalString(),
    phone: optionalString(),
    guardianName: optionalString(),
    guardianPhone: optionalString(),
  })
  .transform((d) => ({
    ...d,
    residenceType: d.residenceType as "HOSTELLER" | "DAY_SCHOLAR" | undefined,
  }));

export const semesterResultRowSchema = z.object({
  studentEmail: z.string().trim().toLowerCase().email("Invalid student email"),
  semester: z.string().trim().min(1, "Semester is required"),
  tgpa: z.coerce.number().min(0, "TGPA must be 0-10").max(10, "TGPA must be 0-10"),
  creditsEarned: optionalInt(0, "Credits earned must be an integer", "Credits earned must be >= 0"),
  backlogs: z.preprocess(
    (v) => (v === undefined || v === null || (typeof v === "string" && v.trim() === "") ? 0 : v),
    z.coerce.number().int("Backlogs must be an integer").min(0, "Backlogs must be >= 0")
  ),
});

export type ValidatedStudentRow = z.infer<typeof studentRowSchema>;
export type ValidatedSubjectRow = z.infer<typeof subjectRowSchema>;
export type ValidatedEnrollmentRow = z.infer<typeof enrollmentRowSchema>;
export type ValidatedAcademicRecordRow = z.infer<typeof academicRecordRowSchema>;
export type ValidatedOutcomeRow = z.infer<typeof outcomeRowSchema>;
export type ValidatedStudentProfileRow = z.infer<typeof studentProfileRowSchema>;
export type ValidatedSemesterResultRow = z.infer<typeof semesterResultRowSchema>;

export type ValidatedRowByType = {
  STUDENTS: ValidatedStudentRow;
  SUBJECTS: ValidatedSubjectRow;
  ENROLLMENTS: ValidatedEnrollmentRow;
  ACADEMIC_RECORDS: ValidatedAcademicRecordRow;
  OUTCOMES: ValidatedOutcomeRow;
  STUDENT_PROFILES: ValidatedStudentProfileRow;
  SEMESTER_RESULTS: ValidatedSemesterResultRow;
};

const SCHEMAS: Record<ImportType, z.ZodTypeAny> = {
  STUDENTS: studentRowSchema,
  SUBJECTS: subjectRowSchema,
  ENROLLMENTS: enrollmentRowSchema,
  ACADEMIC_RECORDS: academicRecordRowSchema,
  OUTCOMES: outcomeRowSchema,
  STUDENT_PROFILES: studentProfileRowSchema,
  SEMESTER_RESULTS: semesterResultRowSchema,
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
    case "STUDENT_PROFILES":
      return String(row.studentEmail ?? "").toLowerCase();
    case "SEMESTER_RESULTS":
      return `${String(row.studentEmail ?? "").toLowerCase()}|${String(row.semester ?? "")}`;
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
