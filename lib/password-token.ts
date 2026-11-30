import crypto from "crypto";
import argon2 from "argon2";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

const ONE_HOUR_MS = 60 * 60 * 1000;

export function hashPasswordToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createPasswordToken(
  userId: string,
  ttlMs: number = ONE_HOUR_MS
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashPasswordToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);

  await prisma.passwordToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return rawToken;
}

export async function consumePasswordToken(
  rawToken: string,
  newPassword: string,
  now: Date = new Date()
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  if (!rawToken || rawToken.length < 16) {
    return { ok: false, error: "Invalid or expired token." };
  }
  if (!newPassword || newPassword.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters." };
  }

  const tokenHash = hashPasswordToken(rawToken);
  const record = await prisma.passwordToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!record) {
    return { ok: false, error: "Invalid or expired token." };
  }
  if (record.usedAt !== null) {
    return { ok: false, error: "This link has already been used." };
  }
  if (record.expiresAt.getTime() <= now.getTime()) {
    return { ok: false, error: "This link has expired." };
  }

  const passwordHash = await argon2.hash(newPassword);

  await prisma.$transaction([
    prisma.passwordToken.update({
      where: { id: record.id },
      data: { usedAt: now },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
  ]);

  await logAudit({
    actorId: record.userId,
    action: "PASSWORD_SET_VIA_TOKEN",
    entity: "User",
    entityId: record.userId,
    metadata: { tokenId: record.id },
  });

  return { ok: true, userId: record.userId };
}
