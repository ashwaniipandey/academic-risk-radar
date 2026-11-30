"use server";

import { revalidatePath } from "next/cache";
import { PermissionError, requireRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  persistMeetingRequestResponse,
  respondMeetingRequestSchema,
  type RespondMeetingRequestInput,
} from "@/lib/meetings/service";

export async function respondHodMeetingRequestAction(
  input: RespondMeetingRequestInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("HOD");

  const parsed = respondMeetingRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid meeting response.",
    };
  }

  const existing = await prisma.meetingRequest.findUnique({
    where: { id: parsed.data.requestId },
    select: {
      id: true,
      studentId: true,
      targetUserId: true,
      targetRole: true,
      topic: true,
      student: { select: { department: true } },
    },
  });

  if (!existing) {
    return { ok: false, error: "Meeting request not found." };
  }

  if (
    existing.targetUserId !== user.id ||
    existing.targetRole !== "HOD" ||
    !user.department ||
    existing.student.department !== user.department
  ) {
    throw new PermissionError(
      "You can only respond to meeting requests addressed to you within your department.",
      403
    );
  }

  await persistMeetingRequestResponse({
    actorId: user.id,
    actorRole: "HOD",
    responderLabel: `HOD ${user.name ?? ""}`.trim(),
    studentId: existing.studentId,
    topic: existing.topic,
    parsed: parsed.data,
  });

  revalidatePath("/hod");
  revalidatePath("/hod/meetings");
  revalidatePath("/student/meetings");

  return { ok: true };
}
