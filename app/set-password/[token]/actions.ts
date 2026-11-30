"use server";

import { createHash } from "crypto";
import { z } from "zod/v4";
import { consumePasswordToken } from "@/lib/password-token";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

const SetPasswordSchema = z
  .object({
    token: z.string().min(10, "Invalid or expired reset link."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function setPasswordWithTokenAction(input: {
  token: string;
  password: string;
  confirmPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = SetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  const tokenHashPrefix = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex")
    .slice(0, 16);

  const rl = await consumeRateLimit({
    key: `set-password:${tokenHashPrefix}`,
    ...RATE_LIMITS.setPassword,
  });
  if (!rl.allowed) {
    return {
      ok: false,
      error: "Too many attempts (429). Please wait a few minutes and try again.",
    };
  }

  const res = await consumePasswordToken(parsed.data.token, parsed.data.password);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}
