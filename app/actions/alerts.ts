"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { requireUser, type SessionUser } from "@/lib/permissions";

export interface HeaderAlertItem {
  id: string;
  studentId: string;
  studentName: string;
  message: string;
  createdAt: string;
}

export async function fetchMyUnreadAlertsAction(): Promise<{
  ok: boolean;
  alerts: HeaderAlertItem[];
}> {
  let user: SessionUser;
  try {
    user = await requireUser();
  } catch {
    return { ok: false, alerts: [] };
  }

  const alerts = await prisma.alert.findMany({
    where: { userId: user.id, read: false },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      studentId: true,
      message: true,
      createdAt: true,
      student: { select: { name: true } },
    },
  });

  return {
    ok: true,
    alerts: alerts.map((a) => ({
      id: a.id,
      studentId: a.studentId,
      studentName: a.student.name,
      message: a.message,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function markOwnAlertReadAction(
  alertId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  let user: SessionUser;
  try {
    user = await requireUser();
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const alert = await prisma.alert.findUnique({
    where: { id: alertId },
    select: { id: true, userId: true },
  });

  if (!alert || alert.userId !== user.id) {
    return { ok: false, error: "Alert not found" };
  }

  await prisma.alert.update({
    where: { id: alertId },
    data: { read: true },
  });

  await logAudit({
    actorId: user.id,
    action: "ALERT_READ",
    entity: "Alert",
    entityId: alertId,
    metadata: {},
  });

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllOwnAlertsReadAction(): Promise<
  { ok: true; count: number } | { ok: false; error: string }
> {
  let user: SessionUser;
  try {
    user = await requireUser();
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const result = await prisma.alert.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });

  await logAudit({
    actorId: user.id,
    action: "ALERTS_MARKED_ALL_READ",
    entity: "Alert",
    entityId: user.id,
    metadata: { count: result.count },
  });

  revalidatePath("/", "layout");
  return { ok: true, count: result.count };
}
