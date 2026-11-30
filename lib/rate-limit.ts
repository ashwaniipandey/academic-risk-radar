import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;

export const RATE_LIMITS = {
  forgotPassword: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },
  setPassword: { maxAttempts: 10, windowMs: 15 * 60 * 1000 },
  invite: { maxAttempts: 20, windowMs: 15 * 60 * 1000 },
  dataExport: { maxAttempts: 20, windowMs: 15 * 60 * 1000 },
  importUpload: { maxAttempts: 15, windowMs: 15 * 60 * 1000 },
} as const;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return NextResponse.json(
    {
      error: `Too many requests. Please wait about ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.max(1, retryAfterSeconds)),
      },
    }
  );
}

/**
 * Database-backed sliding/fixed window rate limiter suitable for serverless runtimes.
 */
export async function consumeRateLimit(params: {
  key: string;
  maxAttempts: number;
  windowMs: number;
  lockoutMs?: number;
}): Promise<RateLimitResult> {
  const now = new Date();
  const existing = await prisma.rateLimit.findUnique({
    where: { key: params.key },
  });

  if (existing?.lockedUntil && existing.lockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.lockedUntil.getTime() - now.getTime()) / 1000)
      ),
    };
  }

  const windowExpired =
    !existing ||
    now.getTime() - existing.windowStart.getTime() >= params.windowMs ||
    Boolean(existing.lockedUntil && existing.lockedUntil <= now);

  if (windowExpired) {
    await prisma.rateLimit.upsert({
      where: { key: params.key },
      update: {
        count: 1,
        windowStart: now,
        lockedUntil: null,
      },
      create: {
        key: params.key,
        count: 1,
        windowStart: now,
        lockedUntil: null,
      },
    });
    return {
      allowed: true,
      remaining: Math.max(0, params.maxAttempts - 1),
      retryAfterSeconds: 0,
    };
  }

  const nextCount = existing.count + 1;
  if (nextCount > params.maxAttempts) {
    const lockedUntil = params.lockoutMs
      ? new Date(now.getTime() + params.lockoutMs)
      : new Date(existing.windowStart.getTime() + params.windowMs);

    await prisma.rateLimit.update({
      where: { key: params.key },
      data: {
        count: nextCount,
        lockedUntil,
      },
    });

    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((lockedUntil.getTime() - now.getTime()) / 1000)
      ),
    };
  }

  await prisma.rateLimit.update({
    where: { key: params.key },
    data: { count: nextCount },
  });

  return {
    allowed: true,
    remaining: Math.max(0, params.maxAttempts - nextCount),
    retryAfterSeconds: 0,
  };
}

export async function checkLoginRateLimit(email: string): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
}> {
  const key = `login:${normalizeEmail(email)}`;
  const record = await prisma.rateLimit.findUnique({ where: { key } });
  if (!record?.lockedUntil) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const now = new Date();
  if (now >= record.lockedUntil) {
    await prisma.rateLimit.deleteMany({ where: { key } });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000)
    ),
  };
}

export async function recordFailedLogin(email: string): Promise<{
  locked: boolean;
  remainingAttempts: number;
}> {
  const key = `login:${normalizeEmail(email)}`;
  const now = new Date();
  const current = await prisma.rateLimit.findUnique({ where: { key } });

  if (current?.lockedUntil && now < current.lockedUntil) {
    return { locked: true, remainingAttempts: 0 };
  }

  const windowExpired =
    !current ||
    now.getTime() - current.windowStart.getTime() >= LOGIN_WINDOW_MS ||
    Boolean(current.lockedUntil && current.lockedUntil <= now);

  const nextCount = windowExpired ? 1 : current.count + 1;
  const windowStart = windowExpired ? now : current.windowStart;

  if (nextCount >= MAX_FAILED_LOGIN_ATTEMPTS) {
    const lockedUntil = new Date(now.getTime() + LOGIN_LOCKOUT_MS);
    await prisma.rateLimit.upsert({
      where: { key },
      update: { count: nextCount, windowStart, lockedUntil },
      create: { key, count: nextCount, windowStart, lockedUntil },
    });
    return { locked: true, remainingAttempts: 0 };
  }

  await prisma.rateLimit.upsert({
    where: { key },
    update: { count: nextCount, windowStart, lockedUntil: null },
    create: { key, count: nextCount, windowStart, lockedUntil: null },
  });

  return {
    locked: false,
    remainingAttempts: MAX_FAILED_LOGIN_ATTEMPTS - nextCount,
  };
}

export async function clearLoginRateLimit(email: string): Promise<void> {
  const key = `login:${normalizeEmail(email)}`;
  await prisma.rateLimit.deleteMany({ where: { key } });
}
