"use server";

import { z } from "zod/v4";
import { prisma } from "@/lib/prisma";
import { createPasswordToken } from "@/lib/password-token";
import { sendTemplatedEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

const ForgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email."),
});

const NEUTRAL_RESPONSE =
  "If an account with that email exists, a password reset link has been sent.";

export async function requestPasswordResetAction(
  emailInput: string
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const parsed = ForgotSchema.safeParse({ email: emailInput });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please enter a valid email.",
    };
  }

  const email = parsed.data.email;
  const rl = await consumeRateLimit({
    key: `forgot-password:${email}`,
    ...RATE_LIMITS.forgotPassword,
  });
  if (!rl.allowed) {
    return { ok: true, message: NEUTRAL_RESPONSE };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, active: true },
  });

  if (user && user.active) {
    const rawToken = await createPasswordToken(user.id);
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ??
      process.env.AUTH_URL ??
      "http://localhost:3000";
    const link = `${appUrl.replace(/\/$/, "")}/set-password/${rawToken}`;

    await sendTemplatedEmail({
      to: user.email,
      toUserId: user.id,
      templateKey: "password_reset",
      variables: { name: user.name, link },
    });

    await logAudit({
      actorId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      entity: "User",
      entityId: user.id,
      metadata: {},
    });
  }

  // Always return the exact same neutral message regardless of whether the email exists
  return { ok: true, message: NEUTRAL_RESPONSE };
}
