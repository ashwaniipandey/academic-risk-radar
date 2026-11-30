import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface LogAuditInput {
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}

export async function logAudit({
  actorId,
  action,
  entity,
  entityId,
  metadata = {},
}: LogAuditInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      entity,
      entityId,
      metadata,
    },
  });
}
