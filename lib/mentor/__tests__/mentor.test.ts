import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUserFindUnique, mockUserFindMany, mockAuditCreate } = vi.hoisted(
  () => ({
    mockUserFindUnique: vi.fn(),
    mockUserFindMany: vi.fn(),
    mockAuditCreate: vi.fn(),
  })
);

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
      findMany: mockUserFindMany,
    },
    auditLog: {
      create: mockAuditCreate,
    },
  },
}));

import { PermissionError, type SessionUser } from "@/lib/permissions";
import { hasNoRecentContact } from "@/lib/mentor/flags";
import {
  getMentorStudentsQueue,
  getStudent360Data,
} from "@/lib/mentor/queries";

describe("mentor dashboard part A", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents a mentor from opening another mentor's student (403)", async () => {
    const mentor: SessionUser = {
      id: "mentor-1",
      role: "MENTOR",
      department: "CSE",
    };

    mockUserFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "mentor-2",
      department: "CSE",
    });

    await expect(getStudent360Data(mentor, "student-9")).rejects.toMatchObject({
      name: "PermissionError",
      status: 403,
    });
    expect(mockAuditCreate).not.toHaveBeenCalled();
  });

  it("queries queue with mentorId scoped strictly to the logged-in mentor", async () => {
    mockUserFindMany.mockResolvedValueOnce([]);
    await getMentorStudentsQueue({ mentorId: "mentor-1" });

    expect(mockUserFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          role: "STUDENT",
          active: true,
          mentorId: "mentor-1",
        }),
      })
    );
  });

  it("computes 'no contact in 7 days' flag accurately", () => {
    const now = new Date("2026-11-29T12:00:00Z");
    const threeDaysAgo = new Date("2026-11-26T12:00:00Z");
    const eightDaysAgo = new Date("2026-11-21T11:59:00Z");

    expect(hasNoRecentContact(null, now)).toBe(true);
    expect(hasNoRecentContact(threeDaysAgo, now)).toBe(false);
    expect(hasNoRecentContact(eightDaysAgo, now)).toBe(true);
  });

  it("exports PermissionError class for 403 handling", () => {
    const err = new PermissionError("Forbidden", 403);
    expect(err.status).toBe(403);
  });
});
