import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { buildAuditWhere } from "@/lib/admin/audit-query";
import { consumeRateLimit, RATE_LIMITS, rateLimitResponse } from "@/lib/rate-limit";

const MAX_EXPORT_ROWS = 10000;

export async function GET(request: Request) {
  try {
    const user = await requireRole("ADMIN");
    const rl = await consumeRateLimit({
      key: `export:${user.id}`,
      ...RATE_LIMITS.dataExport,
    });
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }
    const { searchParams } = new URL(request.url);

    const filters = {
      actor: searchParams.get("actor") ?? undefined,
      action: searchParams.get("action") ?? undefined,
      entity: searchParams.get("entity") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
    };

    const rows = await prisma.auditLog.findMany({
      where: buildAuditWhere(filters),
      orderBy: { createdAt: "desc" },
      take: MAX_EXPORT_ROWS,
      select: {
        id: true,
        createdAt: true,
        action: true,
        entity: true,
        entityId: true,
        metadata: true,
        actor: { select: { name: true, email: true, role: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "AUDIT_LOG_EXPORTED",
      entity: "AuditLog",
      entityId: "csv-export",
      metadata: { rowCount: rows.length, filters },
    });

    const header = [
      "id",
      "timestamp",
      "actorName",
      "actorEmail",
      "actorRole",
      "action",
      "entity",
      "entityId",
      "metadata",
    ];

    const lines = [header.join(",")];
    for (const r of rows) {
      const cols = [
        r.id,
        r.createdAt.toISOString(),
        r.actor.name,
        r.actor.email,
        r.actor.role,
        r.action,
        r.entity,
        r.entityId,
        JSON.stringify(r.metadata),
      ];
      lines.push(
        cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
      );
    }

    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="audit-log-export.csv"`,
      },
    });
  } catch (err) {
    const permRes = toPermissionResponse(err);
    if (permRes) return permRes;
    return NextResponse.json(
      { error: "Failed to export audit log." },
      { status: 500 }
    );
  }
}
