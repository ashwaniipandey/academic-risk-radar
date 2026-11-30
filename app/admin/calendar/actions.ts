"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import {
  CalendarWindowSchema,
  hasCalendarOverlap,
} from "@/lib/admin/calendar";

export async function createCalendarWindowAction(input: {
  name: string;
  startDate: string;
  endDate: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const parsed = CalendarWindowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid calendar window.",
    };
  }

  const startDate = new Date(parsed.data.startDate);
  const endDate = new Date(parsed.data.endDate);

  const existing = await prisma.academicCalendar.findMany({
    select: { id: true, startDate: true, endDate: true },
  });

  if (hasCalendarOverlap(existing, startDate, endDate)) {
    return {
      ok: false,
      error: "This window overlaps with an existing academic calendar window.",
    };
  }

  const created = await prisma.academicCalendar.create({
    data: {
      name: parsed.data.name,
      startDate,
      endDate,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "CALENDAR_WINDOW_CREATED",
    entity: "AcademicCalendar",
    entityId: created.id,
    metadata: {
      name: created.name,
      startDate: created.startDate.toISOString(),
      endDate: created.endDate.toISOString(),
    },
  });

  revalidatePath("/admin/calendar");
  return { ok: true };
}

export async function updateCalendarWindowAction(input: {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const parsed = CalendarWindowSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid calendar window.",
    };
  }

  const startDate = new Date(parsed.data.startDate);
  const endDate = new Date(parsed.data.endDate);

  const existing = await prisma.academicCalendar.findMany({
    select: { id: true, startDate: true, endDate: true },
  });

  if (hasCalendarOverlap(existing, startDate, endDate, input.id)) {
    return {
      ok: false,
      error: "This window overlaps with an existing academic calendar window.",
    };
  }

  const updated = await prisma.academicCalendar.update({
    where: { id: input.id },
    data: {
      name: parsed.data.name,
      startDate,
      endDate,
    },
  });

  await logAudit({
    actorId: actor.id,
    action: "CALENDAR_WINDOW_UPDATED",
    entity: "AcademicCalendar",
    entityId: updated.id,
    metadata: {
      name: updated.name,
      startDate: updated.startDate.toISOString(),
      endDate: updated.endDate.toISOString(),
    },
  });

  revalidatePath("/admin/calendar");
  return { ok: true };
}

export async function deleteCalendarWindowAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const actor = await requireRole("ADMIN");

  const existing = await prisma.academicCalendar.findUnique({
    where: { id },
    select: { id: true, name: true },
  });

  if (!existing) {
    return { ok: false, error: "Calendar window not found." };
  }

  await prisma.academicCalendar.delete({ where: { id } });

  await logAudit({
    actorId: actor.id,
    action: "CALENDAR_WINDOW_DELETED",
    entity: "AcademicCalendar",
    entityId: id,
    metadata: { name: existing.name },
  });

  revalidatePath("/admin/calendar");
  return { ok: true };
}
