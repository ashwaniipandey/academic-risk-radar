import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockDeletionFindUnique,
  mockDeletionUpdate,
  mockUserUpdate,
  mockInterventionUpdateMany,
  mockTransaction,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockDeletionFindUnique: vi.fn(),
  mockDeletionUpdate: vi.fn(),
  mockUserUpdate: vi.fn(),
  mockInterventionUpdateMany: vi.fn(),
  mockTransaction: vi.fn(),
  mockAuditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    deletionRequest: {
      findUnique: mockDeletionFindUnique,
      update: mockDeletionUpdate,
    },
    user: { update: mockUserUpdate, findUnique: vi.fn() },
    intervention: { updateMany: mockInterventionUpdateMany },
    $transaction: mockTransaction,
    auditLog: { create: mockAuditCreate },
  },
}));

import { decideDeletionRequestAction } from "@/app/admin/privacy/actions";
import { saveNotificationTemplateAction } from "@/app/admin/notifications/actions";
import { GET as privacyExportGet } from "@/app/api/admin/privacy/export/route";
import { GET as reportsExportGet } from "@/app/api/admin/reports/route";

const ADMIN_SESSION = { user: { id: "admin-1", role: "ADMIN", department: null, name: "Admin" } };
const MENTOR_SESSION = { user: { id: "mentor-1", role: "MENTOR", department: "CSE", name: "Mentor" } };

beforeEach(() => {
  vi.clearAllMocks();
  mockAuditCreate.mockResolvedValue({});
  mockTransaction.mockImplementation(async (ops: unknown[]) => ops);
});

describe("Privacy deletion approval & admin 403 enforcement", () => {
  it("approving deletion anonymises user, deactivates, and removes private & shared notes", async () => {
    mockAuth.mockResolvedValue(ADMIN_SESSION);
    mockDeletionFindUnique.mockResolvedValueOnce({
      id: "del-1",
      studentId: "student-123456",
      status: "PENDING",
    });
    mockUserUpdate.mockResolvedValueOnce({});
    mockInterventionUpdateMany.mockResolvedValueOnce({ count: 2 });
    mockDeletionUpdate.mockResolvedValueOnce({});

    const res = await decideDeletionRequestAction({
      requestId: "del-1",
      decision: "APPROVED",
    });

    expect(res.ok).toBe(true);
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "student-123456" },
        data: expect.objectContaining({
          name: "Anonymised Student 123456",
          email: "anon-student-123456@deleted.local",
          active: false,
          mentorId: null,
        }),
      })
    );
    expect(mockInterventionUpdateMany).toHaveBeenCalledWith({
      where: { studentId: "student-123456" },
      data: { notes: "[redacted]", sharedNotes: null },
    });
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
  });

  it("blocks non-admin with 403 on privacy, notifications, and report routes", async () => {
    mockAuth.mockResolvedValue(MENTOR_SESSION);

    await expect(
      decideDeletionRequestAction({ requestId: "del-1", decision: "APPROVED" })
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      saveNotificationTemplateAction({
        key: "invite",
        subject: "Hi",
        body: "Body",
      })
    ).rejects.toMatchObject({ status: 403 });

    const expRes = await privacyExportGet(
      new Request("http://localhost/api/admin/privacy/export?studentId=s1")
    );
    expect(expRes.status).toBe(403);

    const repRes = await reportsExportGet(
      new Request("http://localhost/api/admin/reports?format=pdf")
    );
    expect(repRes.status).toBe(403);
  });
});
