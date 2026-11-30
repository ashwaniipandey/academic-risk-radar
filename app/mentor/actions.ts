"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

export async function markAlertReadAction(
  alertId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  let actor: SessionUser;
  try {
    actor = await requireRole("MENTOR");
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
    select: { id: true, userId: true },
  });

  if (!alert || alert.userId !== actor.id) {
    return { ok: false, error: "Alert not found" };
  }

  await prisma.alert.update({
    where: { id: alertId },
    data: { read: true },
  });

  await logAudit({
    actorId: actor.id,
    action: "ALERT_READ",
    entity: "Alert",
    entityId: alertId,
    metadata: {},
  });

  revalidatePath("/mentor", "layout");
  revalidatePath("/mentor");
  revalidatePath("/mentor/students");
  return { ok: true };
}
