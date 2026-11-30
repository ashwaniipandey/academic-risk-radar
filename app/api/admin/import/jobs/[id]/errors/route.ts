import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import type { RowError } from "@/lib/import/types";

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole("ADMIN");
  } catch (err) {
    return toPermissionResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const job = await prisma.importJob.findUnique({
    where: { id },
    select: { id: true, type: true, source: true, errorReport: true },
  });

  if (!job) {
    return NextResponse.json({ error: "Import job not found" }, { status: 404 });
  }

  const errors = Array.isArray(job.errorReport)
    ? (job.errorReport as unknown as RowError[])
    : [];

  const lines = [
    "row,reason",
    ...errors.map((e) => `${e.row},${escapeCsvCell(String(e.reason ?? ""))}`),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="import-errors-${job.id}.csv"`,
    },
  });
}
