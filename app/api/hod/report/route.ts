import { NextResponse } from "next/server";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { getHodReportData } from "@/lib/hod/queries";
import { buildDepartmentReportPdf } from "@/lib/hod/pdf";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit, RATE_LIMITS, rateLimitResponse } from "@/lib/rate-limit";

export async function GET() {
  try {
    const user = await requireRole("HOD");
    const rl = await consumeRateLimit({
      key: `export:${user.id}`,
      ...RATE_LIMITS.dataExport,
    });
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }
    const reportData = await getHodReportData(user);
    const pdfBytes = await buildDepartmentReportPdf(reportData);

    await logAudit({
      actorId: user.id,
      action: "HOD_REPORT_DOWNLOADED",
      entity: "Department",
      entityId: reportData.department,
      metadata: {
        month: reportData.monthLabel,
        totalStudents: reportData.riskCounts.totalStudents,
        highRisk: reportData.riskCounts.high,
      },
    });

    return new Response(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="department-report-${reportData.department}-${reportData.monthLabel}.pdf"`,
      },
    });
  } catch (err) {
    const permRes = toPermissionResponse(err);
    if (permRes) return permRes;
    return NextResponse.json(
      { error: "Failed to generate department report." },
      { status: 500 }
    );
  }
}
