import { z } from "zod/v4";

function isValidDateString(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export const recordAcademicUpdateSchema = z
  .object({
    studentId: z.string().trim().min(1, "Student is required."),
    subjectId: z.string().trim().min(1, "Subject is required."),
    period: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Period must use YYYY-MM format."),
    lecturesHeld: z.coerce
      .number()
      .int("Lectures held must be a whole number.")
      .min(1, "Lectures held must be at least 1."),
    lecturesAttended: z.coerce
      .number()
      .int("Lectures attended must be a whole number.")
      .min(0, "Lectures attended cannot be negative."),
    maxMarks: z.coerce
      .number()
      .positive("Max marks must be greater than 0.")
      .default(100),
    internalMarks: z.coerce
      .number()
      .min(0, "Internal marks cannot be negative."),
    grade: z
      .string()
      .trim()
      .max(6, "Grade cannot exceed 6 characters.")
      .optional(),
    assignmentsSubmitted: z.coerce
      .number()
      .int("Assignments submitted must be a whole number.")
      .min(0, "Assignments submitted cannot be negative."),
    assignmentsTotal: z.coerce
      .number()
      .int("Total assignments must be a whole number.")
      .min(0, "Total assignments cannot be negative."),
  })
  .superRefine((data, ctx) => {
    if (data.lecturesAttended > data.lecturesHeld) {
      ctx.addIssue({
        code: "custom",
        path: ["lecturesAttended"],
        message: "Lectures attended cannot exceed lectures held.",
      });
    }
    if (data.internalMarks > data.maxMarks) {
      ctx.addIssue({
        code: "custom",
        path: ["internalMarks"],
        message: "Internal marks cannot exceed max marks.",
      });
    }
    if (data.assignmentsSubmitted > data.assignmentsTotal) {
      ctx.addIssue({
        code: "custom",
        path: ["assignmentsSubmitted"],
        message: "Assignments submitted cannot exceed total assignments.",
      });
    }
  });

export type RecordAcademicUpdateInput = z.input<typeof recordAcademicUpdateSchema>;

export const createDisciplineRecordSchema = z.object({
  studentId: z.string().trim().min(1, "Student is required."),
  category: z.enum([
    "UMC",
    "DISCIPLINE",
    "ATTENDANCE_WARNING",
    "MISCONDUCT",
  ]),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(140, "Title cannot exceed 140 characters."),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters.")
    .max(1500, "Description cannot exceed 1500 characters."),
  actionTaken: z
    .string()
    .trim()
    .max(500, "Action taken cannot exceed 500 characters.")
    .optional(),
  incidentDate: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isValidDateString(val), {
      message: "Incident date must be a valid date.",
    }),
  referTo: z.enum(["HOD", "MENTOR", "BOTH"]).optional().default("BOTH"),
});

export type CreateDisciplineRecordInput = z.input<
  typeof createDisciplineRecordSchema
>;

export const updateDisciplineStatusSchema = z.object({
  recordId: z.string().trim().min(1, "Record ID is required."),
  status: z.enum(["ACTIVE", "UNDER_REVIEW", "RESOLVED"]),
  actionTaken: z
    .string()
    .trim()
    .max(500, "Action taken cannot exceed 500 characters.")
    .optional(),
});

export type UpdateDisciplineStatusInput = z.input<
  typeof updateDisciplineStatusSchema
>;

export const createStudentTaskSchema = z.object({
  studentId: z.string().trim().min(1, "Student is required."),
  subjectId: z.string().trim().optional(),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(140, "Title cannot exceed 140 characters."),
  description: z
    .string()
    .trim()
    .max(1000, "Description cannot exceed 1000 characters.")
    .optional(),
  dueDate: z
    .string()
    .trim()
    .min(1, "Due date is required.")
    .refine((val) => isValidDateString(val), {
      message: "Due date must be a valid date.",
    }),
});

export type CreateStudentTaskInput = z.input<typeof createStudentTaskSchema>;

export const createFacultyNoteSchema = z.object({
  studentId: z.string().trim().min(1, "Student is required."),
  subjectId: z.string().trim().optional(),
  visibility: z.enum([
    "FACULTY_ONLY",
    "MENTOR_AND_HOD",
    "SHARED_WITH_STUDENT",
  ]),
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(140, "Title cannot exceed 140 characters."),
  content: z
    .string()
    .trim()
    .min(5, "Note content must be at least 5 characters.")
    .max(1500, "Note content cannot exceed 1500 characters."),
});

export type CreateFacultyNoteInput = z.input<typeof createFacultyNoteSchema>;
