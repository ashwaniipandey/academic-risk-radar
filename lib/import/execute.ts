import type { DataSource, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateTempPassword } from "@/lib/password";
import { logAudit } from "@/lib/audit";
import { validateRows } from "@/lib/import/validate";
import type { DryRunPreview, ImportType, RowError } from "@/lib/import/types";

const BATCH_SIZE = 500;

export async function dryRunImport(
  type: ImportType,
  rawRows: Record<string, string>[],
  mapping: Record<string, string>
): Promise<DryRunPreview> {
  const { rowResults, errors } = validateRows(type, rawRows, mapping);
  const allErrors: RowError[] = [...errors];

  const existingStudents = new Map<string, { id: string; role: string }>();
  const existingSubjects = new Map<string, { id: string }>();
  const existingKeys = new Set<string>();

  if (type === "STUDENTS") {
    const emails = rowResults
      .filter((r) => r.validData)
      .map((r) => (r.validData as { email: string }).email);
    const users = emails.length
      ? await prisma.user.findMany({
          where: { email: { in: emails } },
          select: { id: true, email: true, role: true },
        })
      : [];
    users.forEach((u) => existingStudents.set(u.email.toLowerCase(), u));
  } else if (type === "SUBJECTS") {
    const codes = rowResults
      .filter((r) => r.validData)
      .map((r) => (r.validData as { code: string }).code);
    const subjects = codes.length
      ? await prisma.subject.findMany({
          where: { code: { in: codes } },
          select: { id: true, code: true },
        })
      : [];
    subjects.forEach((s) => existingSubjects.set(s.code.toUpperCase(), s));
  } else {
    const emails = [
      ...new Set(
        rowResults
          .filter((r) => r.validData)
          .map((r) => (r.validData as { studentEmail: string }).studentEmail)
      ),
    ];
    const codes =
      type === "ENROLLMENTS" || type === "ACADEMIC_RECORDS"
        ? [
            ...new Set(
              rowResults
                .filter((r) => r.validData)
                .map((r) => (r.validData as { subjectCode: string }).subjectCode)
            ),
          ]
        : [];
    const [students, subjects] = await Promise.all([
      emails.length
        ? prisma.user.findMany({
            where: { email: { in: emails }, role: "STUDENT" },
            select: { id: true, email: true, role: true },
          })
        : [],
      codes.length
        ? prisma.subject.findMany({
            where: { code: { in: codes } },
            select: { id: true, code: true },
          })
        : [],
    ]);
    students.forEach((u) => existingStudents.set(u.email.toLowerCase(), u));
    subjects.forEach((s) => existingSubjects.set(s.code.toUpperCase(), s));

    const studentIds = students.map((s) => s.id);
    const subjectIds = subjects.map((s) => s.id);

    if (type === "OUTCOMES" && studentIds.length) {
      const rows = await prisma.studentOutcome.findMany({
        where: { studentId: { in: studentIds } },
        select: { studentId: true, period: true },
      });
      rows.forEach((r) => existingKeys.add(`${r.studentId}|${r.period}`));
    } else if (type === "STUDENT_PROFILES" && studentIds.length) {
      const rows = await prisma.studentProfile.findMany({
        where: { studentId: { in: studentIds } },
        select: { studentId: true },
      });
      rows.forEach((r) => existingKeys.add(r.studentId));
    } else if (type === "SEMESTER_RESULTS" && studentIds.length) {
      const rows = await prisma.semesterResult.findMany({
        where: { studentId: { in: studentIds } },
        select: { studentId: true, semester: true },
      });
      rows.forEach((r) => existingKeys.add(`${r.studentId}|${r.semester}`));
    } else if (studentIds.length && subjectIds.length) {
      if (type === "ENROLLMENTS") {
        const rows = await prisma.enrollment.findMany({
          where: { studentId: { in: studentIds }, subjectId: { in: subjectIds } },
          select: { studentId: true, subjectId: true, semester: true },
        });
        rows.forEach((r) =>
          existingKeys.add(`${r.studentId}|${r.subjectId}|${r.semester}`)
        );
      } else if (type === "ACADEMIC_RECORDS") {
        const rows = await prisma.academicRecord.findMany({
          where: { studentId: { in: studentIds }, subjectId: { in: subjectIds } },
          select: { studentId: true, subjectId: true, period: true },
        });
        rows.forEach((r) =>
          existingKeys.add(`${r.studentId}|${r.subjectId}|${r.period}`)
        );
      }
    }
  }

  let newCount = 0;
  let updatedCount = 0;
  let invalidCount = 0;
  const previewRows: DryRunPreview["previewRows"] = [];

  for (const r of rowResults) {
    let status: "NEW" | "UPDATE" | "INVALID" = "NEW";
    let err = r.error;

    if (!err && r.validData) {
      if (type === "STUDENTS") {
        const d = r.validData as { email: string };
        const ex = existingStudents.get(d.email);
        if (ex?.role === "ADMIN") {
          err = "Cannot import or overwrite ADMIN user";
        } else if (ex) {
          status = "UPDATE";
        }
      } else if (type === "SUBJECTS") {
        const d = r.validData as { code: string };
        if (existingSubjects.has(d.code.toUpperCase())) {
          status = "UPDATE";
        }
      } else if (type === "ENROLLMENTS") {
        const d = r.validData as { studentEmail: string; subjectCode: string; semester: string };
        const st = existingStudents.get(d.studentEmail);
        const sub = existingSubjects.get(d.subjectCode.toUpperCase());
        if (!st) err = `Student not found: ${d.studentEmail}`;
        else if (!sub) err = `Subject not found: ${d.subjectCode}`;
        else if (existingKeys.has(`${st.id}|${sub.id}|${d.semester}`)) status = "UPDATE";
      } else if (type === "ACADEMIC_RECORDS") {
        const d = r.validData as { studentEmail: string; subjectCode: string; period: string };
        const st = existingStudents.get(d.studentEmail);
        const sub = existingSubjects.get(d.subjectCode.toUpperCase());
        if (!st) err = `Student not found: ${d.studentEmail}`;
        else if (!sub) err = `Subject not found: ${d.subjectCode}`;
        else if (existingKeys.has(`${st.id}|${sub.id}|${d.period}`)) status = "UPDATE";
      } else if (type === "OUTCOMES") {
        const d = r.validData as { studentEmail: string; period: string };
        const st = existingStudents.get(d.studentEmail);
        if (!st) err = `Student not found: ${d.studentEmail}`;
        else if (existingKeys.has(`${st.id}|${d.period}`)) status = "UPDATE";
      } else if (type === "STUDENT_PROFILES") {
        const d = r.validData as { studentEmail: string };
        const st = existingStudents.get(d.studentEmail);
        if (!st) err = `Student not found: ${d.studentEmail}`;
        else if (existingKeys.has(st.id)) status = "UPDATE";
      } else if (type === "SEMESTER_RESULTS") {
        const d = r.validData as { studentEmail: string; semester: string };
        const st = existingStudents.get(d.studentEmail);
        if (!st) err = `Student not found: ${d.studentEmail}`;
        else if (existingKeys.has(`${st.id}|${d.semester}`)) status = "UPDATE";
      }
    }

    if (err) {
      status = "INVALID";
      invalidCount++;
      if (!r.error) allErrors.push({ row: r.rowNumber, reason: err });
    } else if (status === "UPDATE") {
      updatedCount++;
    } else {
      newCount++;
    }

    if (previewRows.length < 20) {
      previewRows.push({
        rowNumber: r.rowNumber,
        status,
        data: r.mapped,
        error: err,
      });
    }
  }

  return {
    totalRows: rawRows.length,
    newCount,
    updatedCount,
    invalidCount,
    errors: allErrors,
    previewRows,
  };
}

export async function executeImport(params: {
  actorId: string;
  type: ImportType;
  source: DataSource;
  rawRows: Record<string, string>[];
  mapping: Record<string, string>;
}): Promise<{ jobId: string; importedCount: number; errorCount: number }> {
  const { actorId, type, source, rawRows, mapping } = params;
  const { valid, errors } = validateRows(type, rawRows, mapping);
  const allErrors: RowError[] = [...errors];
  let importedCount = 0;

  if (type === "STUDENTS") {
    const rows = valid as Array<{
      rowNumber: number;
      data: { name: string; email: string; department: string; semester: string; mentorEmail?: string };
    }>;

    const emails = rows.map((r) => r.data.email);
    const mentorEmails = [
      ...new Set(rows.map((r) => r.data.mentorEmail).filter(Boolean) as string[]),
    ];

    const [existingUsers, mentors] = await Promise.all([
      emails.length
        ? prisma.user.findMany({
            where: { email: { in: emails } },
            select: { email: true, role: true },
          })
        : [],
      mentorEmails.length
        ? prisma.user.findMany({
            where: { email: { in: mentorEmails }, role: "MENTOR", active: true },
            select: { id: true, email: true },
          })
        : [],
    ]);

    const existingMap = new Map(existingUsers.map((u) => [u.email.toLowerCase(), u.role]));
    const mentorMap = new Map(mentors.map((m) => [m.email.toLowerCase(), m.id]));

    const toProcess: Array<{
      name: string;
      email: string;
      department: string;
      mentorId: string | null;
      passwordHash?: string;
      isUpdate: boolean;
    }> = [];

    for (const r of rows) {
      const existingRole = existingMap.get(r.data.email);
      if (existingRole === "ADMIN") {
        allErrors.push({ row: r.rowNumber, reason: "Cannot overwrite ADMIN user" });
        continue;
      }
      const mentorId = r.data.mentorEmail
        ? mentorMap.get(r.data.mentorEmail) ?? null
        : null;
      if (r.data.mentorEmail && !mentorId) {
        allErrors.push({
          row: r.rowNumber,
          reason: `Mentor not found or inactive: ${r.data.mentorEmail}`,
        });
        continue;
      }

      const isUpdate = Boolean(existingRole);
      const passwordHash = isUpdate ? undefined : (await generateTempPassword()).hash;
      toProcess.push({
        name: r.data.name,
        email: r.data.email,
        department: r.data.department,
        mentorId,
        passwordHash,
        isUpdate,
      });
    }

    for (let i = 0; i < toProcess.length; i += BATCH_SIZE) {
      const batch = toProcess.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((item) =>
          item.isUpdate
            ? prisma.user.update({
                where: { email: item.email },
                data: {
                  name: item.name,
                  department: item.department,
                  ...(item.mentorId ? { mentorId: item.mentorId } : {}),
                  source,
                },
              })
            : prisma.user.create({
                data: {
                  name: item.name,
                  email: item.email,
                  role: "STUDENT",
                  department: item.department,
                  mentorId: item.mentorId,
                  passwordHash: item.passwordHash!,
                  mustChangePassword: true,
                  active: true,
                  source,
                },
              })
        )
      );
      importedCount += batch.length;
    }
  } else if (type === "SUBJECTS") {
    const rows = valid as Array<{
      rowNumber: number;
      data: { code: string; name: string; department: string };
    }>;

    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map(({ data }) =>
          prisma.subject.upsert({
            where: { code: data.code },
            update: { name: data.name, department: data.department, source },
            create: { code: data.code, name: data.name, department: data.department, source },
          })
        )
      );
      importedCount += batch.length;
    }
  } else if (type === "ENROLLMENTS") {
    const rows = valid as Array<{
      rowNumber: number;
      data: { studentEmail: string; subjectCode: string; semester: string };
    }>;

    const emails = [...new Set(rows.map((r) => r.data.studentEmail))];
    const codes = [...new Set(rows.map((r) => r.data.subjectCode))];
    const [students, subjects] = await Promise.all([
      prisma.user.findMany({
        where: { email: { in: emails }, role: "STUDENT" },
        select: { id: true, email: true },
      }),
      prisma.subject.findMany({
        where: { code: { in: codes } },
        select: { id: true, code: true },
      }),
    ]);
    const studentMap = new Map(students.map((s) => [s.email.toLowerCase(), s.id]));
    const subjectMap = new Map(subjects.map((s) => [s.code.toUpperCase(), s.id]));

    const resolved: Array<{ studentId: string; subjectId: string; semester: string }> = [];
    for (const r of rows) {
      const studentId = studentMap.get(r.data.studentEmail);
      const subjectId = subjectMap.get(r.data.subjectCode.toUpperCase());
      if (!studentId) {
        allErrors.push({ row: r.rowNumber, reason: `Student not found: ${r.data.studentEmail}` });
        continue;
      }
      if (!subjectId) {
        allErrors.push({ row: r.rowNumber, reason: `Subject not found: ${r.data.subjectCode}` });
        continue;
      }
      resolved.push({ studentId, subjectId, semester: r.data.semester });
    }

    for (let i = 0; i < resolved.length; i += BATCH_SIZE) {
      const batch = resolved.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((item) =>
          prisma.enrollment.upsert({
            where: {
              studentId_subjectId_semester: {
                studentId: item.studentId,
                subjectId: item.subjectId,
                semester: item.semester,
              },
            },
            update: {},
            create: item,
          })
        )
      );
      importedCount += batch.length;
    }
  } else if (type === "ACADEMIC_RECORDS") {
    const rows = valid as Array<{
      rowNumber: number;
      data: {
        studentEmail: string;
        subjectCode: string;
        period: string;
        lecturesHeld?: number;
        lecturesAttended?: number;
        attendancePct: number;
        internalMarks: number;
        maxMarks: number;
        grade?: string;
        assignmentsSubmitted: number;
        assignmentsTotal: number;
      };
    }>;

    const emails = [...new Set(rows.map((r) => r.data.studentEmail))];
    const codes = [...new Set(rows.map((r) => r.data.subjectCode))];
    const [students, subjects] = await Promise.all([
      prisma.user.findMany({
        where: { email: { in: emails }, role: "STUDENT" },
        select: { id: true, email: true },
      }),
      prisma.subject.findMany({
        where: { code: { in: codes } },
        select: { id: true, code: true },
      }),
    ]);
    const studentMap = new Map(students.map((s) => [s.email.toLowerCase(), s.id]));
    const subjectMap = new Map(subjects.map((s) => [s.code.toUpperCase(), s.id]));

    const resolved: Array<{
      studentId: string;
      subjectId: string;
      period: string;
      lecturesHeld?: number;
      lecturesAttended?: number;
      attendancePct: number;
      internalMarks: number;
      maxMarks: number;
      grade?: string;
      assignmentsSubmitted: number;
      assignmentsTotal: number;
    }> = [];

    for (const r of rows) {
      const studentId = studentMap.get(r.data.studentEmail);
      const subjectId = subjectMap.get(r.data.subjectCode.toUpperCase());
      if (!studentId) {
        allErrors.push({ row: r.rowNumber, reason: `Student not found: ${r.data.studentEmail}` });
        continue;
      }
      if (!subjectId) {
        allErrors.push({ row: r.rowNumber, reason: `Subject not found: ${r.data.subjectCode}` });
        continue;
      }
      resolved.push({
        studentId,
        subjectId,
        period: r.data.period,
        lecturesHeld: r.data.lecturesHeld,
        lecturesAttended: r.data.lecturesAttended,
        attendancePct: r.data.attendancePct,
        internalMarks: r.data.internalMarks,
        maxMarks: r.data.maxMarks,
        grade: r.data.grade,
        assignmentsSubmitted: r.data.assignmentsSubmitted,
        assignmentsTotal: r.data.assignmentsTotal,
      });
    }

    for (let i = 0; i < resolved.length; i += BATCH_SIZE) {
      const batch = resolved.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((item) =>
          prisma.academicRecord.upsert({
            where: {
              studentId_subjectId_period: {
                studentId: item.studentId,
                subjectId: item.subjectId,
                period: item.period,
              },
            },
            update: {
              attendancePct: item.attendancePct,
              internalMarks: item.internalMarks,
              maxMarks: item.maxMarks,
              assignmentsSubmitted: item.assignmentsSubmitted,
              assignmentsTotal: item.assignmentsTotal,
              ...(item.lecturesHeld !== undefined ? { lecturesHeld: item.lecturesHeld } : {}),
              ...(item.lecturesAttended !== undefined ? { lecturesAttended: item.lecturesAttended } : {}),
              ...(item.grade !== undefined ? { grade: item.grade } : {}),
              source,
            },
            create: {
              studentId: item.studentId,
              subjectId: item.subjectId,
              period: item.period,
              attendancePct: item.attendancePct,
              lecturesHeld: item.lecturesHeld ?? null,
              lecturesAttended: item.lecturesAttended ?? null,
              internalMarks: item.internalMarks,
              maxMarks: item.maxMarks,
              grade: item.grade ?? null,
              assignmentsSubmitted: item.assignmentsSubmitted,
              assignmentsTotal: item.assignmentsTotal,
              source,
            },
          })
        )
      );
      importedCount += batch.length;
    }
  } else if (type === "OUTCOMES") {
    const rows = valid as Array<{
      rowNumber: number;
      data: {
        studentEmail: string;
        period: string;
        result: "PASS" | "FAIL" | "DROPOUT";
      };
    }>;

    const emails = [...new Set(rows.map((r) => r.data.studentEmail))];
    const students = await prisma.user.findMany({
      where: { email: { in: emails }, role: "STUDENT" },
      select: { id: true, email: true },
    });
    const studentMap = new Map(students.map((s) => [s.email.toLowerCase(), s.id]));

    const resolved: Array<{
      studentId: string;
      period: string;
      result: "PASS" | "FAIL" | "DROPOUT";
    }> = [];

    for (const r of rows) {
      const studentId = studentMap.get(r.data.studentEmail);
      if (!studentId) {
        allErrors.push({
          row: r.rowNumber,
          reason: `Student not found: ${r.data.studentEmail}`,
        });
        continue;
      }
      resolved.push({
        studentId,
        period: r.data.period,
        result: r.data.result,
      });
    }

    for (let i = 0; i < resolved.length; i += BATCH_SIZE) {
      const batch = resolved.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((item) =>
          prisma.studentOutcome.upsert({
            where: {
              studentId_period: {
                studentId: item.studentId,
                period: item.period,
              },
            },
            update: { result: item.result, source },
            create: { ...item, source },
          })
        )
      );
      importedCount += batch.length;
    }
  } else if (type === "STUDENT_PROFILES") {
    const rows = valid as Array<{
      rowNumber: number;
      data: {
        studentEmail: string;
        regNo?: string;
        section?: string;
        batch?: string;
        currentSemester?: string;
        cgpa?: number;
        residenceType?: "HOSTELLER" | "DAY_SCHOLAR";
        hostelName?: string;
        roomNumber?: string;
        phone?: string;
        guardianName?: string;
        guardianPhone?: string;
      };
    }>;

    const emails = [...new Set(rows.map((r) => r.data.studentEmail))];
    const regNos = [
      ...new Set(rows.map((r) => r.data.regNo).filter(Boolean) as string[]),
    ];

    const [students, existingRegProfiles] = await Promise.all([
      prisma.user.findMany({
        where: { email: { in: emails }, role: "STUDENT" },
        select: { id: true, email: true },
      }),
      regNos.length
        ? prisma.studentProfile.findMany({
            where: { regNo: { in: regNos } },
            select: { studentId: true, regNo: true },
          })
        : [],
    ]);

    const studentMap = new Map(students.map((s) => [s.email.toLowerCase(), s.id]));
    const regOwner = new Map(
      existingRegProfiles
        .filter((p) => p.regNo)
        .map((p) => [p.regNo as string, p.studentId])
    );
    const seenFileRegNos = new Set<string>();

    const resolved: Array<{
      studentId: string;
      data: (typeof rows)[number]["data"];
    }> = [];

    for (const r of rows) {
      const studentId = studentMap.get(r.data.studentEmail);
      if (!studentId) {
        allErrors.push({
          row: r.rowNumber,
          reason: `Student not found: ${r.data.studentEmail}`,
        });
        continue;
      }
      if (r.data.regNo) {
        const existingOwner = regOwner.get(r.data.regNo);
        if (existingOwner && existingOwner !== studentId) {
          allErrors.push({
            row: r.rowNumber,
            reason: `regNo already assigned to another student: ${r.data.regNo}`,
          });
          continue;
        }
        if (seenFileRegNos.has(r.data.regNo)) {
          allErrors.push({
            row: r.rowNumber,
            reason: `Duplicate regNo in file: ${r.data.regNo}`,
          });
          continue;
        }
        seenFileRegNos.add(r.data.regNo);
      }
      resolved.push({ studentId, data: r.data });
    }

    for (let i = 0; i < resolved.length; i += BATCH_SIZE) {
      const batch = resolved.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map(({ studentId, data }) => {
          const patch = {
            ...(data.regNo !== undefined ? { regNo: data.regNo } : {}),
            ...(data.section !== undefined ? { section: data.section } : {}),
            ...(data.batch !== undefined ? { batch: data.batch } : {}),
            ...(data.currentSemester !== undefined
              ? { currentSemester: data.currentSemester }
              : {}),
            ...(data.cgpa !== undefined ? { cgpa: data.cgpa } : {}),
            ...(data.residenceType !== undefined
              ? { residenceType: data.residenceType }
              : {}),
            ...(data.hostelName !== undefined ? { hostelName: data.hostelName } : {}),
            ...(data.roomNumber !== undefined ? { roomNumber: data.roomNumber } : {}),
            ...(data.phone !== undefined ? { phone: data.phone } : {}),
            ...(data.guardianName !== undefined
              ? { guardianName: data.guardianName }
              : {}),
            ...(data.guardianPhone !== undefined
              ? { guardianPhone: data.guardianPhone }
              : {}),
          };

          return prisma.studentProfile.upsert({
            where: { studentId },
            update: patch,
            create: {
              studentId,
              residenceType: data.residenceType ?? "DAY_SCHOLAR",
              ...patch,
            },
          });
        })
      );
      importedCount += batch.length;
    }
  } else if (type === "SEMESTER_RESULTS") {
    const rows = valid as Array<{
      rowNumber: number;
      data: {
        studentEmail: string;
        semester: string;
        tgpa: number;
        creditsEarned?: number;
        backlogs: number;
      };
    }>;

    const emails = [...new Set(rows.map((r) => r.data.studentEmail))];
    const students = await prisma.user.findMany({
      where: { email: { in: emails }, role: "STUDENT" },
      select: { id: true, email: true },
    });
    const studentMap = new Map(students.map((s) => [s.email.toLowerCase(), s.id]));

    const resolved: Array<{
      studentId: string;
      semester: string;
      tgpa: number;
      creditsEarned?: number;
      backlogs: number;
    }> = [];

    for (const r of rows) {
      const studentId = studentMap.get(r.data.studentEmail);
      if (!studentId) {
        allErrors.push({
          row: r.rowNumber,
          reason: `Student not found: ${r.data.studentEmail}`,
        });
        continue;
      }
      resolved.push({
        studentId,
        semester: r.data.semester,
        tgpa: r.data.tgpa,
        creditsEarned: r.data.creditsEarned,
        backlogs: r.data.backlogs,
      });
    }

    for (let i = 0; i < resolved.length; i += BATCH_SIZE) {
      const batch = resolved.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((item) =>
          prisma.semesterResult.upsert({
            where: {
              studentId_semester: {
                studentId: item.studentId,
                semester: item.semester,
              },
            },
            update: {
              tgpa: item.tgpa,
              backlogs: item.backlogs,
              ...(item.creditsEarned !== undefined
                ? { creditsEarned: item.creditsEarned }
                : {}),
              source,
            },
            create: {
              studentId: item.studentId,
              semester: item.semester,
              tgpa: item.tgpa,
              creditsEarned: item.creditsEarned ?? null,
              backlogs: item.backlogs,
              source,
            },
          })
        )
      );
      importedCount += batch.length;
    }
  }

  const status =
    importedCount === 0 && allErrors.length > 0 ? "FAILED" : "COMPLETED";

  const job = await prisma.importJob.create({
    data: {
      type,
      source,
      status,
      rowCount: rawRows.length,
      errorCount: allErrors.length,
      errorReport: allErrors as unknown as Prisma.InputJsonValue,
      createdById: actorId,
    },
    select: { id: true },
  });

  await logAudit({
    actorId,
    action: "IMPORT_EXECUTED",
    entity: "ImportJob",
    entityId: job.id,
    metadata: {
      type,
      source,
      status,
      rowCount: rawRows.length,
      importedCount,
      errorCount: allErrors.length,
    },
  });

  return { jobId: job.id, importedCount, errorCount: allErrors.length };
}

export async function deleteSourceData(params: {
  actorId: string;
  source: DataSource;
}): Promise<{
  academicRecords: number;
  enrollments: number;
  subjects: number;
  users: number;
  importJobs: number;
}> {
  const { actorId, source } = params;

  const counts = await prisma.$transaction(async (tx) => {
    const academicRecords = await tx.academicRecord.deleteMany({ where: { source } });
    await tx.semesterResult.deleteMany({ where: { source } });
    const enrollments = await tx.enrollment.deleteMany({
      where: {
        OR: [
          { student: { source, role: { not: "ADMIN" } } },
          { subject: { source } },
        ],
      },
    });
    const subjects = await tx.subject.deleteMany({ where: { source } });
    const users = await tx.user.deleteMany({
      where: { source, role: { not: "ADMIN" } },
    });
    const importJobs = await tx.importJob.deleteMany({ where: { source } });

    return {
      academicRecords: academicRecords.count,
      enrollments: enrollments.count,
      subjects: subjects.count,
      users: users.count,
      importJobs: importJobs.count,
    };
  });

  await logAudit({
    actorId,
    action: "SOURCE_DATA_DELETED",
    entity: "DataSource",
    entityId: source,
    metadata: counts,
  });

  return counts;
}
