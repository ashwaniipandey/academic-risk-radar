import { NextResponse } from "next/server";
import {
  assertCanViewStudent,
  requireUser,
  toPermissionResponse,
} from "@/lib/permissions";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { buildStudentProfilePdf } from "@/lib/students/profile-pdf";
import { logAudit } from "@/lib/audit";
import {
  consumeRateLimit,
  RATE_LIMITS,
  rateLimitResponse,
} from "@/lib/rate-limit";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    await assertCanViewStudent(user, id);

    const rl = await consumeRateLimit({
      key: `export:${user.id}`,
      ...RATE_LIMITS.dataExport,
    });
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    const profile = await getStudentFullProfile(user, id, { skipAudit: true });
    if (!profile) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const pdfBytes = await buildStudentProfilePdf(profile, {
      viewerRole: user.role,
      viewerId: user.id,
    });

    await logAudit({
      actorId: user.id,
      action: "STUDENT_REPORT_DOWNLOAD",
      entity: "User",
      entityId: id,
      metadata: {
        viewerRole: user.role,
        regNo: profile.studentProfile?.regNo ?? null,
      },
    });

    const slug = (profile.studentProfile?.regNo || profile.student.id)
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    return new Response(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="student-report-${slug || id}.pdf"`,
      },
    });
  } catch (err) {
    const permRes = toPermissionResponse(err);
    if (permRes) return permRes;
    return NextResponse.json(
      { error: "Failed to generate student report." },
      { status: 500 }
    );
  }
}
