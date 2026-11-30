import { NextResponse } from "next/server";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { getStudentExportData } from "@/lib/student/queries";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit, RATE_LIMITS, rateLimitResponse } from "@/lib/rate-limit";

export async function GET(request: Request) {
  let user;
  try {
    user = await requireRole("STUDENT");
  } catch (err) {
    return toPermissionResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await consumeRateLimit({
    key: `export:${user.id}`,
    ...RATE_LIMITS.dataExport,
  });
  if (!rl.allowed) {
    return rateLimitResponse(rl.retryAfterSeconds);
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") ?? "json";

  const data = await getStudentExportData(user.id);

  await logAudit({
    actorId: user.id,
    action: "STUDENT_DATA_EXPORT",
    entity: "User",
    entityId: user.id,
    metadata: { format },
  });

  if (format === "csv") {
    const rows: string[][] = [
      ["type", "field", "value"],
    ];

    // Profile
    rows.push(["profile", "name", data.profile?.name ?? ""]);
    rows.push(["profile", "email", data.profile?.email ?? ""]);
    rows.push(["profile", "department", data.profile?.department ?? ""]);
    rows.push(["profile", "source", data.profile?.source ?? ""]);

    // Academic records
    for (const r of data.records) {
      rows.push([
        "academic_record",
        `${r.subject.code} | ${r.period}`,
        `attendance=${r.attendancePct}% marks=${r.internalMarks} assignments=${r.assignmentsSubmitted}/${r.assignmentsTotal}`,
      ]);
    }

    // Risk scores
    for (const rs of data.riskScores) {
      rows.push([
        "risk_score",
        rs.createdAt.toISOString().slice(0, 10),
        `score=${rs.score} level=${rs.level}`,
      ]);
    }

    // Interventions (sharedNotes only — private notes are NEVER exported)
    for (const iv of data.interventions) {
      rows.push([
        "intervention",
        iv.meetingDate.toISOString().slice(0, 10),
        `type=${iv.type} status=${iv.status} outcome=${iv.outcome ?? "—"} sharedNotes=${iv.sharedNotes ?? ""}`,
      ]);
    }

    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="my-academic-data.csv"`,
      },
    });
  }

  // JSON — strip private notes (never selected, but be explicit)
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: data.profile,
    enrollments: data.enrollments,
    academicRecords: data.records,
    riskScores: data.riskScores,
    // Explicitly omit 'notes' — only sharedNotes is in the select
    interventions: data.interventions.map((iv) => ({
      id: iv.id,
      type: iv.type,
      meetingDate: iv.meetingDate,
      sharedNotes: iv.sharedNotes,
      status: iv.status,
      outcome: iv.outcome,
      followUpDate: iv.followUpDate,
      createdAt: iv.createdAt,
      mentorName: iv.mentor.name,
      actionItems: iv.actionItems,
    })),
  };

  return NextResponse.json(payload, {
    headers: {
      "Content-Disposition": `attachment; filename="my-academic-data.json"`,
    },
  });
}
