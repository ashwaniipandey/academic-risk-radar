import type { Prisma } from "@prisma/client";

export interface AuditLogFilters {
  actor?: string;
  action?: string;
  entity?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function buildAuditWhere(
  filters: AuditLogFilters
): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.actor?.trim()) {
    const q = filters.actor.trim();
    where.actor = {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { id: q },
      ],
    };
  }

  if (filters.action?.trim()) {
    where.action = { contains: filters.action.trim(), mode: "insensitive" };
  }

  if (filters.entity?.trim()) {
    where.entity = { contains: filters.entity.trim(), mode: "insensitive" };
  }

  if (filters.dateFrom || filters.dateTo) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (filters.dateFrom) {
      const d = new Date(filters.dateFrom);
      if (!Number.isNaN(d.getTime())) createdAt.gte = d;
    }
    if (filters.dateTo) {
      const d = new Date(filters.dateTo);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        createdAt.lte = d;
      }
    }
    if (createdAt.gte || createdAt.lte) {
      where.createdAt = createdAt;
    }
  }

  return where;
}
