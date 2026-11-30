import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit, RATE_LIMITS, rateLimitResponse } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const actor = await requireRole("ADMIN");
    const rl = await consumeRateLimit({
      key: `export:${actor.id}`,
      ...RATE_LIMITS.dataExport,
    });
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId")?.trim();

    if (!studentId) {
      return NextResponse.json(
        { error: "studentId query parameter is required" },
        { status: 400 }
      );
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId, role: "STUDENT" },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        active: true,
        source: true,
        createdAt: true,
        enrollments: {
          select: {
            semester: true,
            subject: { select: { code: true, name: true } },
          },
        },
        academicRecords: {
          orderBy: { period: "asc" },
          select: {
            period: true,
            attendancePct: true,
            internalMarks: true,
            assignmentsSubmitted: true,
            assignmentsTotal: true,
            subject: { select: { code: true, name: true } },
          },
        },
        riskScores: {
          orderBy: { createdAt: "asc" },
          select: { score: true, level: true, reasons: true, createdAt: true },
        },
        studentInterventions: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            type: true,
            meetingDate: true,
            status: true,
            outcome: true,
            sharedNotes: true,
            createdAt: true,
          },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await logAudit({
      actorId: actor.id,
      action: "ADMIN_STUDENT_EXPORTED",
      entity: "User",
      entityId: student.id,
      metadata: {},
    });

    return NextResponse.json(
      { exportedAt: new Date().toISOString(), student },
      {
        headers: {
          "Content-Disposition": `attachment; filename="student-${student.id}.json"`,
        },
      }
    );
  } catch (err) {
    const permRes = toPermissionResponse(err);
    if (permRes) return permRes;
    return NextResponse.json(
      { error: "Failed to export student data." },
      { status: 500 }
    );
  }
}
