import type { Role } from "@prisma/client";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { StudentFullProfile } from "@/lib/students/full-profile";
import { filterNotesForRole } from "@/lib/students/note-visibility";
import { computeSubjectAttendance } from "@/lib/attendance";

/**
 * Sanitize text for PDF StandardFonts (WinAnsi encoding) so Unicode symbols
 * never throw during PDF generation.
 */
export function toWinAnsiSafe(input: string): string {
  return String(input ?? "")
    .replace(/[\u2014\u2013\u2212]/g, "-")
    .replace(/[\u00B7\u2022]/g, "|")
    .replace(/\u2265/g, ">=")
    .replace(/\u2264/g, "<=")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2192/g, "->")
    .replace(/\u00D7/g, "x")
    .replace(/\u0394/g, "delta")
    .replace(/[^\x20-\x7E]/g, " ");
}

function wrapLines(text: string, maxChars: number): string[] {
  const clean = toWinAnsiSafe(text).replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) {
      line = w;
    } else if (line.length + 1 + w.length <= maxChars) {
      line += ` ${w}`;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function buildStudentProfilePdf(
  profile: StudentFullProfile,
  options: { viewerRole: Role; viewerId?: string }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const marginX = 46;
  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 48;

  const ensureSpace = (needed: number) => {
    if (y - needed < 48) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - 48;
    }
  };

  const drawText = (
    text: string,
    opts: {
      size?: number;
      bold?: boolean;
      x?: number;
      color?: [number, number, number];
      maxChars?: number;
    } = {}
  ) => {
    const size = opts.size ?? 10;
    const x = opts.x ?? marginX;
    const f = opts.bold ? boldFont : font;
    const [r, g, b] = opts.color ?? [0.1, 0.1, 0.14];
    const maxChars = opts.maxChars ?? (size >= 13 ? 72 : 92);
    const lines = wrapLines(text, maxChars);
    for (const line of lines) {
      ensureSpace(size + 6);
      page.drawText(line, { x, y, size, font: f, color: rgb(r, g, b) });
      y -= size + 5;
    }
  };

  const drawSection = (title: string) => {
    y -= 6;
    ensureSpace(24);
    drawText(title, { size: 12, bold: true, color: [0.15, 0.15, 0.35] });
  };

  const sp = profile.studentProfile;
  const residenceLabel = sp
    ? sp.residenceType === "HOSTELLER"
      ? `Hosteller${sp.hostelName ? ` - ${sp.hostelName}` : ""}${sp.roomNumber ? `, Room ${sp.roomNumber}` : ""}`
      : "Day Scholar / Outsider"
    : "Day Scholar / Not specified";

  // Title Header
  drawText("Academic Risk Radar - Student A-to-Z Profile Report", {
    size: 16,
    bold: true,
    color: [0.1, 0.1, 0.2],
  });
  drawText(
    `Generated: ${new Date().toISOString().slice(0, 10)}   |   Viewer Role: ${options.viewerRole}`,
    { size: 9, color: [0.4, 0.4, 0.45] }
  );
  y -= 4;

  // 1. Identity & Residence
  drawSection("1. Student Identity & Campus Profile");
  drawText(
    `Name: ${profile.student.name}   |   Email: ${profile.student.email}   |   Reg No: ${sp?.regNo ?? "N/A"}`
  );
  drawText(
    `Department: ${profile.student.department ?? "N/A"}   |   Section: ${sp?.section ?? "N/A"}   |   Batch: ${sp?.batch ?? "N/A"}   |   Semester: ${sp?.currentSemester ?? profile.enrollments[0]?.semester ?? "N/A"}`
  );
  drawText(
    `Residence: ${residenceLabel}   |   Assigned Mentor: ${profile.student.mentor?.name ?? "Unassigned"}`
  );
  if (sp?.phone || sp?.guardianName || sp?.guardianPhone) {
    drawText(
      `Phone: ${sp.phone ?? "N/A"}   |   Guardian: ${sp.guardianName ?? "N/A"} (${sp.guardianPhone ?? "N/A"})`
    );
  }

  // 2. Academic Standing & Semester TGPA
  drawSection("2. Academic Standing & Semester Results");
  const latestSem =
    profile.semesterResults.length > 0
      ? profile.semesterResults[profile.semesterResults.length - 1]
      : null;
  const totalBacklogs = profile.semesterResults.reduce(
    (sum, s) => sum + s.backlogs,
    0
  );
  drawText(
    `Current CGPA: ${sp?.cgpa != null ? `${sp.cgpa.toFixed(2)} / 10` : "Not recorded"}   |   Latest TGPA: ${latestSem ? `${latestSem.tgpa.toFixed(2)} (${latestSem.semester})` : "N/A"}   |   Total Backlogs: ${totalBacklogs}`
  );
  if (profile.semesterResults.length === 0) {
    drawText("No semester TGPA results imported yet.");
  } else {
    for (const sem of profile.semesterResults) {
      drawText(
        `- ${sem.semester}: TGPA ${sem.tgpa.toFixed(2)} | Credits: ${sem.creditsEarned ?? "N/A"} | Backlogs: ${sem.backlogs}`,
        { size: 9.5 }
      );
    }
  }

  // 3. Overall & Subject-Wise Attendance + Marks/Grades
  drawSection("3. Overall & Subject-Wise Attendance, Marks & Grades");
  const att = profile.overallAttendance;
  drawText(
    `Overall Attendance: ${att.totalSubjects > 0 ? `${att.overallAttendancePct.toFixed(1)}% (${att.band})` : "N/A"}   |   Total Subjects: ${att.totalSubjects}   |   Classes Attended / Held: ${att.totalLecturesHeld > 0 ? `${att.totalLecturesAttended} / ${att.totalLecturesHeld}` : "Not logged"}`
  );
  if (profile.academicRecords.length === 0) {
    drawText("No subject academic records imported.");
  } else {
    drawText(
      "Period | Subject | Held | Attended | Att % | Marks | Grade | Assignments",
      { size: 9, bold: true }
    );
    for (const rec of profile.academicRecords) {
      const sub = computeSubjectAttendance(
        {
          lecturesHeld: rec.lecturesHeld,
          lecturesAttended: rec.lecturesAttended,
          attendancePct: rec.attendancePct,
        },
        profile.targetAttendancePct
      );
      drawText(
        `${rec.period} | ${rec.subjectCode} (${rec.subjectName}) | ${sub.lecturesHeld ?? "-"} | ${sub.lecturesAttended ?? "-"} | ${sub.attendancePct.toFixed(1)}% (${sub.band}) | ${rec.internalMarks.toFixed(1)}/${rec.maxMarks.toFixed(0)} | ${rec.grade ?? "-"} | ${rec.assignmentsSubmitted}/${rec.assignmentsTotal}`,
        { size: 8.5 }
      );
    }
  }

  // 4. Current Risk Score & Explainable Reasons
  drawSection("4. Risk Score & Explainable Reasons");
  if (!profile.latestRisk) {
    drawText("No risk score calculated yet.");
  } else {
    drawText(
      `Score: ${Math.round(profile.latestRisk.score)} / 100 (${profile.latestRisk.level} RISK)   |   Model v${profile.latestRisk.modelVersion}`,
      { bold: true }
    );
    for (const reason of profile.latestRisk.reasons) {
      drawText(`- ${reason}`, { size: 9.5 });
    }
  }

  // 5. UMC & Discipline History
  drawSection("5. UMC & Disciplinary Record History");
  if (profile.disciplineRecords.length === 0) {
    drawText("No UMC or disciplinary records on file (Clear).");
  } else {
    for (const d of profile.disciplineRecords) {
      drawText(
        `- [${d.category} | ${d.severity} | ${d.status}] ${d.title} (${d.incidentDate.slice(0, 10)}, by ${d.reportedByName} / ${d.reportedByRole})`,
        { size: 9.5, bold: true }
      );
      drawText(`  Details: ${d.description}`, { size: 9 });
      if (d.actionTaken) {
        drawText(`  Action Taken: ${d.actionTaken}`, { size: 9 });
      }
    }
  }

  // 6. Tasks Summary & Scoped Faculty Notes (NEVER private mentor Intervention.notes)
  drawSection("6. Assigned Tasks & Faculty Notes");
  if (profile.studentTasks.length === 0) {
    drawText("No assigned student tasks.");
  } else {
    for (const t of profile.studentTasks) {
      drawText(
        `- [${t.status}] ${t.title}${t.subjectCode ? ` (${t.subjectCode})` : ""} | Due ${t.dueDate.slice(0, 10)} | By ${t.assignedByName}`,
        { size: 9.5 }
      );
    }
  }

  const scopedNotes = filterNotesForRole(
    profile.facultyNotes,
    options.viewerRole,
    options.viewerId ?? ""
  );
  if (scopedNotes.length === 0) {
    drawText("No notes visible for this viewer role.", { size: 9.5 });
  } else {
    for (const n of scopedNotes) {
      drawText(
        `- [${n.visibility}] ${n.title} (${n.createdAt.slice(0, 10)} by ${n.authorName} / ${n.authorRole}): ${n.content}`,
        { size: 9 }
      );
    }
  }

  return pdfDoc.save();
}
