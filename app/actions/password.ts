"use server";

import argon2 from "argon2";
import { z } from "zod/v4";
import { unstable_update } from "@/auth";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { getRoleHomePath, requireUser, type SessionUser } from "@/lib/permissions";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(10, "New password must be at least 10 characters."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must differ from current password.",
    path: ["newPassword"],
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: true; redirectTo: string } | { ok: false; error: string }> {
  let user: SessionUser;
  try {
    user = await requireUser();
  } catch {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = ChangePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const rl = await consumeRateLimit({
    key: `change-password:${user.id}`,
    ...RATE_LIMITS.setPassword,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many attempts (429). Please wait a few minutes and try again.",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, passwordHash: true, active: true },
  });

  if (!dbUser || !dbUser.active) {
    return { ok: false, error: "Account not found or inactive." };
  }

  const matches = await argon2.verify(
    dbUser.passwordHash,
    parsed.data.currentPassword
  );
  if (!matches) {
    return { ok: false, error: "Current password is incorrect." };
  }

  const newHash = await argon2.hash(parsed.data.newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: newHash,
      mustChangePassword: false,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "PASSWORD_CHANGED",
    entity: "User",
    entityId: user.id,
    metadata: {},
  });

  await unstable_update({ user: { mustChangePassword: false } });

  return { ok: true, redirectTo: getRoleHomePath(user.role) };
}
