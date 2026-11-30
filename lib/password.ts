import crypto from "crypto";
import argon2 from "argon2";

/**
 * Generates a secure temporary password (12 chars) and its argon2 hash.
 */
export async function generateTempPassword(): Promise<{
  password: string;
  hash: string;
}> {
  const password = crypto.randomBytes(9).toString("base64url").slice(0, 12);
  const hash = await argon2.hash(password);
  return { password, hash };
}
