import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockTokenFindUnique,
  mockTokenCreate,
  mockTokenUpdate,
  mockUserFindUnique,
  mockUserUpdate,
  mockTransaction,
  mockAuditCreate,
  mockEmailLogCreate,
  mockTemplateFindUnique,
} = vi.hoisted(() => ({
  mockTokenFindUnique: vi.fn(),
  mockTokenCreate: vi.fn(),
  mockTokenUpdate: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockUserUpdate: vi.fn(),
  mockTransaction: vi.fn(),
  mockAuditCreate: vi.fn(),
  mockEmailLogCreate: vi.fn(),
  mockTemplateFindUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    passwordToken: {
      findUnique: mockTokenFindUnique,
      create: mockTokenCreate,
      update: mockTokenUpdate,
    },
    user: {
      findUnique: mockUserFindUnique,
      update: mockUserUpdate,
    },
    $transaction: mockTransaction,
    auditLog: { create: mockAuditCreate },
    emailLog: { create: mockEmailLogCreate },
    notificationTemplate: { findUnique: mockTemplateFindUnique },
    rateLimit: {
      findUnique: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
    },
  },
}));

import { consumePasswordToken } from "@/lib/password-token";
import { requestPasswordResetAction } from "@/app/forgot-password/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mockAuditCreate.mockResolvedValue({});
  mockEmailLogCreate.mockResolvedValue({});
  mockTemplateFindUnique.mockResolvedValue(null);
  mockTransaction.mockImplementation(async (ops: unknown[]) => ops);
});

describe("consumePasswordToken", () => {
  const now = new Date("2026-11-30T10:00:00Z");

  it("rejects an already-used token (single-use)", async () => {
    mockTokenFindUnique.mockResolvedValueOnce({
      id: "tok-1",
      userId: "u1",
      expiresAt: new Date("2026-11-30T10:30:00Z"),
      usedAt: new Date("2026-11-30T09:45:00Z"),
    });

    const res = await consumePasswordToken("a".repeat(32), "StrongPass1!", now);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/already been used/i);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("rejects an expired token", async () => {
    mockTokenFindUnique.mockResolvedValueOnce({
      id: "tok-2",
      userId: "u1",
      expiresAt: new Date("2026-11-30T09:59:00Z"),
      usedAt: null,
    });

    const res = await consumePasswordToken("b".repeat(32), "StrongPass1!", now);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/expired/i);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("updates password and marks token used for a valid token", async () => {
    mockTokenFindUnique.mockResolvedValueOnce({
      id: "tok-3",
      userId: "u1",
      expiresAt: new Date("2026-11-30T10:50:00Z"),
      usedAt: null,
    });
    mockTokenUpdate.mockResolvedValueOnce({});
    mockUserUpdate.mockResolvedValueOnce({});

    const res = await consumePasswordToken("c".repeat(32), "StrongPass1!", now);
    expect(res).toEqual({ ok: true, userId: "u1" });
    expect(mockTransaction).toHaveBeenCalledTimes(1);
    expect(mockTokenUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "tok-3" } })
    );
  });
});

describe("requestPasswordResetAction", () => {
  it("returns the exact same neutral message for unknown and known emails", async () => {
    mockUserFindUnique.mockResolvedValueOnce(null);
    const unknownRes = await requestPasswordResetAction("nobody@uni.edu");

    mockUserFindUnique.mockResolvedValueOnce({
      id: "u1",
      name: "Alice",
      email: "alice@uni.edu",
      active: true,
    });
    mockTokenCreate.mockResolvedValueOnce({});
    const knownRes = await requestPasswordResetAction("alice@uni.edu");

    expect(unknownRes).toEqual(knownRes);
    expect(unknownRes.ok).toBe(true);
  });
});
