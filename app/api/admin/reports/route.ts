import { NextResponse } from "next/server";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit, RATE_LIMITS, rateLimitResponse } from "@/lib/rate-limit";
import {
  buildInstitutionReportExcel,
  buildInstitutionReportPdf,
  getInstitutionReportData,
} from "@/lib/admin/reports";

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
    const format = searchParams.get("format") === "xlsx" ? "xlsx" : "pdf";
    const department = searchParams.get("department") ?? "ALL";
    const month = searchParams.get("month") ?? undefined;

    const data = await getInstitutionReportData({ department, month });

    await logAudit({
      actorId: actor.id,
      action: "INSTITUTION_REPORT_DOWNLOADED",
      entity: "Report",
      entityId: `${data.department}-${data.monthLabel}`,
      metadata: { format, department: data.department, month: data.monthLabel },
    });

    if (format === "xlsx") {
      const bytes = await buildInstitutionReportExcel(data);
      return new Response(Buffer.from(bytes), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="institution-report-${data.department}-${data.monthLabel}.xlsx"`,
        },
      });
    }

    const pdfBytes = await buildInstitutionReportPdf(data);
    return new Response(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="institution-report-${data.department}-${data.monthLabel}.pdf"`,
      },
    });
  } catch (err) {
    const permRes = toPermissionResponse(err);
    if (permRes) return permRes;
    return NextResponse.json(
      { error: "Failed to generate report." },
      { status: 500 }
    );
  }
}
