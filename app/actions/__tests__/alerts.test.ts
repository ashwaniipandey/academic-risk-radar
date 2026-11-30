import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockAlertFindUnique,
  mockAlertUpdate,
  mockAlertUpdateMany,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockAlertFindUnique: vi.fn(),
  mockAlertUpdate: vi.fn(),
  mockAlertUpdateMany: vi.fn(),
  mockAuditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    alert: {
      findUnique: mockAlertFindUnique,
      update: mockAlertUpdate,
      updateMany: mockAlertUpdateMany,
      findMany: vi.fn().mockResolvedValue([]),
    },
    auditLog: { create: mockAuditCreate },
  },
}));

import {
  markAllOwnAlertsReadAction,
  markOwnAlertReadAction,
} from "@/app/actions/alerts";

describe("app/actions/alerts permissions and read updates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuditCreate.mockResolvedValue({});
  });

  it("denies markOwnAlertReadAction when alert belongs to another user", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "hod-1", role: "HOD", department: "CSE" },
    });
    mockAlertFindUnique.mockResolvedValueOnce({ id: "a1", userId: "admin-1" });

    const res = await markOwnAlertReadAction("a1");
    expect(res.ok).toBe(false);
    expect(mockAlertUpdate).not.toHaveBeenCalled();
  });

  it("marks own alert as read for any role (e.g. HOD, ADMIN)", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "admin-1", role: "ADMIN", department: null },
    });
    mockAlertFindUnique.mockResolvedValueOnce({ id: "a1", userId: "admin-1" });
    mockAlertUpdate.mockResolvedValueOnce({});

    const res = await markOwnAlertReadAction("a1");
    expect(res.ok).toBe(true);
    expect(mockAlertUpdate).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { read: true },
    });
  });

  it("markAllOwnAlertsReadAction only updates unread alerts owned by current user", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "hod-1", role: "HOD", department: "CSE" },
    });
    mockAlertUpdateMany.mockResolvedValueOnce({ count: 3 });

    const res = await markAllOwnAlertsReadAction();
    expect(res).toEqual({ ok: true, count: 3 });
    expect(mockAlertUpdateMany).toHaveBeenCalledWith({
      where: { userId: "hod-1", read: false },
      data: { read: true },
    });
  });
});
