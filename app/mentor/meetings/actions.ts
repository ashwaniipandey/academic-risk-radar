"use server";

import { revalidatePath } from "next/cache";
import { PermissionError, requireRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  persistMeetingRequestResponse,
  respondMeetingRequestSchema,
  type RespondMeetingRequestInput,
} from "@/lib/meetings/service";

export async function respondMentorMeetingRequestAction(
  input: RespondMeetingRequestInput
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireRole("MENTOR");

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
    },
  });

  if (!existing) {
    return { ok: false, error: "Meeting request not found." };
  }

  if (existing.targetUserId !== user.id || existing.targetRole !== "MENTOR") {
    throw new PermissionError(
      "You do not have permission to respond to this meeting request.",
      403
    );
  }

  await persistMeetingRequestResponse({
    actorId: user.id,
    actorRole: "MENTOR",
    responderLabel: `Mentor ${user.name ?? ""}`.trim(),
    studentId: existing.studentId,
    topic: existing.topic,
    parsed: parsed.data,
  });

  revalidatePath("/mentor");
  revalidatePath("/mentor/meetings");
  revalidatePath("/student/meetings");

  return { ok: true };
}
