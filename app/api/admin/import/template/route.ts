import { NextRequest, NextResponse } from "next/server";
import { requireRole, toPermissionResponse } from "@/lib/permissions";
import { SAMPLE_TEMPLATES } from "@/lib/import/templates";
import type { ImportType } from "@/lib/import/types";

export async function GET(req: NextRequest) {
  try {
    await requireRole("ADMIN");
  } catch (err) {
    return toPermissionResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const type = req.nextUrl.searchParams.get("type") as ImportType | null;
  if (!type || !(type in SAMPLE_TEMPLATES)) {
    return NextResponse.json({ error: "Invalid template type" }, { status: 400 });
  }

  const template = SAMPLE_TEMPLATES[type];
  return new NextResponse(template.csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${template.filename}"`,
    },
  });
}
