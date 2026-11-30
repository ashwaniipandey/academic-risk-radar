import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { HodReportData } from "@/lib/hod/queries";

function formatDelta(n: number): string {
  if (n > 0) return `+${n}`;
  return String(n);
}

/**
 * Generate a monthly department summary PDF.
 * Contains ONLY aggregate counts, subject summaries, and mentor workload — NO student names.
 */
export async function buildDepartmentReportPdf(
  data: HodReportData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { height } = page.getSize();
  let y = height - 50;

  const ensureSpace = (needed: number) => {
    if (y - needed < 50) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = height - 50;
    }
  };

  const drawText = (
    text: string,
    opts: { size?: number; bold?: boolean; x?: number; color?: [number, number, number] } = {}
  ) => {
    const size = opts.size ?? 10;
    const x = opts.x ?? 50;
    const f = opts.bold ? boldFont : font;
    const [r, g, b] = opts.color ?? [0.1, 0.1, 0.15];
    ensureSpace(size + 8);
    page.drawText(text, { x, y, size, font: f, color: rgb(r, g, b) });
    y -= size + 6;
  };

  // Header
  drawText("Academic Risk Radar — Monthly Department Report", {
    size: 16,
    bold: true,
    color: [0.18, 0.16, 0.45],
  });
  drawText(`Department: ${data.department}   |   Month: ${data.monthLabel}`, {
    size: 11,
    bold: true,
  });
  y -= 8;

  // Risk summary
  drawText("1. Risk Summary & Month-over-Month Change", { size: 12, bold: true });
  drawText(`Total Active Students: ${data.riskCounts.totalStudents}`);
  drawText(
    `High Risk: ${data.riskCounts.high} (${formatDelta(data.delta.high)} vs last month)`
  );
  drawText(
    `Medium Risk: ${data.riskCounts.medium} (${formatDelta(data.delta.medium)} vs last month)`
  );
  drawText(
    `Low Risk: ${data.riskCounts.low} (${formatDelta(data.delta.low)} vs last month)`
  );
  drawText(
    `Unattended High-Risk Cases (no action in 14 days): ${data.unattendedCasesCount}`,
    { bold: true }
  );
  y -= 8;

  // Top 5 weak subjects
  drawText("2. Top 5 Weak Subjects (by Attendance Below Threshold)", {
    size: 12,
    bold: true,
  });
  if (data.topWeakSubjects.length === 0) {
    drawText("No subject attendance records available.");
  } else {
    for (const s of data.topWeakSubjects) {
      drawText(
        `- ${s.subjectCode} (${s.subjectName}): ${s.belowAttendancePct}% below threshold (${s.belowAttendanceCount}/${s.totalStudents} students)`
      );
    }
  }
  y -= 8;

  // Mentor workload table
  drawText("3. Mentor Workload", { size: 12, bold: true });
  if (data.mentorWorkload.length === 0) {
    drawText("No mentors assigned to this department.");
  } else {
    drawText("Mentor | Assigned | High Risk | Open Interventions | Unattended (14d)", {
      size: 9,
      bold: true,
    });
    for (const m of data.mentorWorkload) {
      drawText(
        `${m.mentorName} | ${m.assignedStudents} | ${m.highRiskCount} | ${m.openInterventions} | ${m.unattended14DaysCount}`,
        { size: 9 }
      );
    }
  }

  return pdfDoc.save();
}
