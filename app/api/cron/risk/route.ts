import { NextRequest, NextResponse } from "next/server";
import { recalculateAll } from "@/lib/risk/service";
import { captureException } from "@/lib/sentry";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const cronHeader = req.headers.get("x-cron-secret");

  const provided = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : cronHeader;

  if (!secret || provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await recalculateAll();
    return NextResponse.json(result, { status: 200 });
  } catch {
    // Retry once on failure
    try {
      const retryResult = await recalculateAll();
      return NextResponse.json({ ...retryResult, retried: true }, { status: 200 });
    } catch (retryErr) {
      await captureException(retryErr, { route: "/api/cron/risk" });
      const message =
        retryErr instanceof Error ? retryErr.message : "Risk recalculation failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }
}
