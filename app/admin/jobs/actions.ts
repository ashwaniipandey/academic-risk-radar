"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { recalculateAll } from "@/lib/risk/service";

export async function retryRiskJobAction(
  jobId: string
): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const job = await prisma.jobRun.findUnique({
    where: { id: jobId },
    select: { id: true, name: true, status: true },
  });

  if (!job) {
    return { ok: false, error: "Job run not found." };
  }

  const res = await recalculateAll(actor.id);

  await logAudit({
    actorId: actor.id,
    action: "JOB_RETRIED",
    entity: "JobRun",
    entityId: job.id,
    metadata: {
      retriedJobName: job.name,
      newStatus: res.status,
      processed: res.processed,
      failed: res.failed,
    },
  });

  revalidatePath("/admin/jobs");
  revalidatePath("/admin/risk");
  return { ok: true, status: res.status };
}
