import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import { computeMonthOverMonthCounts } from "@/lib/hod/calculations";

export interface InstitutionReportData {
  department: string; // "ALL" or department name
  monthLabel: string; // YYYY-MM
  riskCounts: { totalStudents: number; high: number; medium: number; low: number };
  delta: { high: number; medium: number; low: number };
  interventionsByStatus: { OPEN: number; IN_PROGRESS: number; RESOLVED: number };
  interventionsByOutcome: {
    IMPROVED: number;
    NO_CHANGE: number;
    ESCALATED: number;
  };
  topWeakSubjects: Array<{
    subjectCode: string;
    subjectName: string;
    totalStudents: number;
    belowCount: number;
    belowPct: number;
  }>;
  dataCompletenessPct: number;
  departments: string[];
}

export async function getInstitutionReportData(filters: {
  department?: string;
  month?: string;
}): Promise<InstitutionReportData> {
  const now = new Date();
  const monthLabel =
    filters.month && /^\d{4}-\d{2}$/.test(filters.month)
      ? filters.month
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [yStr, mStr] = monthLabel.split("-");
  const startOfMonth = new Date(Number(yStr), Number(mStr) - 1, 1);
  const endOfMonth = new Date(Number(yStr), Number(mStr), 0, 23, 59, 59, 999);

  const deptScope =
    filters.department && filters.department !== "ALL"
      ? filters.department
      : undefined;

  const [students, interventions, records, settings, deptRows] = await Promise.all([
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        active: true,
        ...(deptScope ? { department: deptScope } : {}),
      },
      select: {
        id: true,
        mentorId: true,
        riskScores: {
          where: { createdAt: { lte: endOfMonth } },
          orderBy: { createdAt: "desc" },
          select: { level: true, createdAt: true },
        },
        _count: { select: { academicRecords: true } },
      },
    }),
    prisma.intervention.findMany({
      where: {
        createdAt: { lte: endOfMonth },
        student: {
          role: "STUDENT",
          ...(deptScope ? { department: deptScope } : {}),
        },
      },
      select: { status: true, outcome: true },
    }),
    prisma.academicRecord.findMany({
      where: {
        student: {
          role: "STUDENT",
          active: true,
          ...(deptScope ? { department: deptScope } : {}),
        },
      },
      orderBy: { period: "desc" },
      select: {
        studentId: true,
        subjectId: true,
        attendancePct: true,
        subject: { select: { code: true, name: true } },
      },
    }),
    getOrCreateRiskSettings(),
    prisma.user.findMany({
      where: { role: "STUDENT", department: { not: null } },
      distinct: ["department"],
      select: { department: true },
    }),
  ]);

  const mom = computeMonthOverMonthCounts(students, startOfMonth);

  const interventionsByStatus = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0 };
  const interventionsByOutcome = { IMPROVED: 0, NO_CHANGE: 0, ESCALATED: 0 };
  for (const iv of interventions) {
    interventionsByStatus[iv.status] += 1;
    if (iv.outcome) interventionsByOutcome[iv.outcome] += 1;
  }

  const attendanceLimit = settings.limits.attendancePct;
  const latestByStudentSubject = new Map<
    string,
    { subjectId: string; code: string; name: string; attendancePct: number }
  >();
  for (const r of records) {
    const key = `${r.studentId}::${r.subjectId}`;
    if (!latestByStudentSubject.has(key)) {
      latestByStudentSubject.set(key, {
        subjectId: r.subjectId,
        code: r.subject.code,
        name: r.subject.name,
        attendancePct: r.attendancePct,
      });
    }
  }

  const subjectStats = new Map<
    string,
    { code: string; name: string; total: number; below: number }
  >();
  for (const r of latestByStudentSubject.values()) {
    const cur = subjectStats.get(r.subjectId) ?? {
      code: r.code,
      name: r.name,
      total: 0,
      below: 0,
    };
    cur.total += 1;
    if (r.attendancePct < attendanceLimit) cur.below += 1;
    subjectStats.set(r.subjectId, cur);
  }

  const topWeakSubjects = [...subjectStats.values()]
    .map((s) => ({
      subjectCode: s.code,
      subjectName: s.name,
      totalStudents: s.total,
      belowCount: s.below,
      belowPct: s.total > 0 ? Math.round((s.below / s.total) * 100) : 0,
    }))
    .sort((a, b) => b.belowPct - a.belowPct)
    .slice(0, 5);

  const completeStudents = students.filter(
    (s) => Boolean(s.mentorId) && s._count.academicRecords > 0
  ).length;
  const dataCompletenessPct =
    students.length > 0
      ? Math.round((completeStudents / students.length) * 100)
      : 100;

  return {
    department: deptScope ?? "ALL",
    monthLabel,
    riskCounts: mom.current,
    delta: mom.delta,
    interventionsByStatus,
    interventionsByOutcome,
    topWeakSubjects,
    dataCompletenessPct,
    departments: deptRows
      .map((d) => d.department)
      .filter((d): d is string => Boolean(d))
      .sort(),
  };
}

/**
 * Generate aggregate-only PDF report (zero student names).
 */
export async function buildInstitutionReportPdf(
  data: InstitutionReportData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([595.28, 841.89]);
  let y = 790;
  const draw = (text: string, size = 10, isBold = false) => {
    page.drawText(text, {
      x: 50,
      y,
      size,
      font: isBold ? bold : font,
      color: rgb(0.1, 0.1, 0.15),
    });
    y -= size + 7;
  };

  draw("Academic Risk Radar — Institution Report", 16, true);
  draw(`Scope: ${data.department}   |   Month: ${data.monthLabel}`, 11, true);
  y -= 8;

  draw("1. Risk Summary & Month-over-Month Change", 12, true);
  draw(`Total Active Students: ${data.riskCounts.totalStudents}`);
  draw(`High Risk: ${data.riskCounts.high} (delta: ${data.delta.high})`);
  draw(`Medium Risk: ${data.riskCounts.medium} (delta: ${data.delta.medium})`);
  draw(`Low Risk: ${data.riskCounts.low} (delta: ${data.delta.low})`);
  draw(`Data Completeness: ${data.dataCompletenessPct}%`);
  y -= 8;

  draw("2. Interventions Summary", 12, true);
  draw(
    `Status — Open: ${data.interventionsByStatus.OPEN}, In Progress: ${data.interventionsByStatus.IN_PROGRESS}, Resolved: ${data.interventionsByStatus.RESOLVED}`
  );
  draw(
    `Outcomes — Improved: ${data.interventionsByOutcome.IMPROVED}, No Change: ${data.interventionsByOutcome.NO_CHANGE}, Escalated: ${data.interventionsByOutcome.ESCALATED}`
  );
  y -= 8;

  draw("3. Top 5 Weak Subjects", 12, true);
  if (data.topWeakSubjects.length === 0) {
    draw("No subject records available.");
  } else {
    for (const s of data.topWeakSubjects) {
      draw(
        `- ${s.subjectCode} (${s.subjectName}): ${s.belowPct}% below threshold (${s.belowCount}/${s.totalStudents})`
      );
    }
  }

  return pdfDoc.save();
}

/**
 * Generate aggregate-only Excel workbook (zero student names).
 */
export async function buildInstitutionReportExcel(
  data: InstitutionReportData
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const summary = wb.addWorksheet("Summary");
  summary.addRow(["Metric", "Value", "MoM Change"]);
  summary.addRow(["Department Scope", data.department, ""]);
  summary.addRow(["Month", data.monthLabel, ""]);
  summary.addRow(["Total Students", data.riskCounts.totalStudents, ""]);
  summary.addRow(["High Risk", data.riskCounts.high, data.delta.high]);
  summary.addRow(["Medium Risk", data.riskCounts.medium, data.delta.medium]);
  summary.addRow(["Low Risk", data.riskCounts.low, data.delta.low]);
  summary.addRow(["Data Completeness %", data.dataCompletenessPct, ""]);
  summary.addRow(["Interventions OPEN", data.interventionsByStatus.OPEN, ""]);
  summary.addRow([
    "Interventions IN_PROGRESS",
    data.interventionsByStatus.IN_PROGRESS,
    "",
  ]);
  summary.addRow([
    "Interventions RESOLVED",
    data.interventionsByStatus.RESOLVED,
    "",
  ]);
  summary.addRow(["Outcome IMPROVED", data.interventionsByOutcome.IMPROVED, ""]);
  summary.addRow([
    "Outcome NO_CHANGE",
    data.interventionsByOutcome.NO_CHANGE,
    "",
  ]);
  summary.addRow([
    "Outcome ESCALATED",
    data.interventionsByOutcome.ESCALATED,
    "",
  ]);

  const subjectsSheet = wb.addWorksheet("Top Weak Subjects");
  subjectsSheet.addRow([
    "Subject Code",
    "Subject Name",
    "Below Threshold",
    "Total Students",
    "Below %",
  ]);
  for (const s of data.topWeakSubjects) {
    subjectsSheet.addRow([
      s.subjectCode,
      s.subjectName,
      s.belowCount,
      s.totalStudents,
      s.belowPct,
    ]);
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}
