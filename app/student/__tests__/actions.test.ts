import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockActionItemFindUnique,
  mockActionItemUpdate,
  mockAlertFindUnique,
  mockAlertUpdate,
  mockAlertCreate,
  mockUserFindUnique,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockActionItemFindUnique: vi.fn(),
  mockActionItemUpdate: vi.fn(),
  mockAlertFindUnique: vi.fn(),
  mockAlertUpdate: vi.fn(),
  mockAlertCreate: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockAuditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    actionItem: {
      findUnique: mockActionItemFindUnique,
      update: mockActionItemUpdate,
    },
    alert: {
      findUnique: mockAlertFindUnique,
      update: mockAlertUpdate,
      create: mockAlertCreate,
    },
    user: {
      findUnique: mockUserFindUnique,
    },
    auditLog: { create: mockAuditCreate },
  },
}));

import {
  toggleMyActionItemAction,
  requestMeetingAction,
  markMyAlertReadAction,
} from "@/app/student/actions";
import { PermissionError } from "@/lib/permissions";

const STUDENT_SESSION = {
  user: { id: "student-1", role: "STUDENT", department: "CSE", name: "Alice" },
};
const MENTOR_SESSION = {
  user: { id: "mentor-1", role: "MENTOR", department: "CSE", name: "Bob" },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockAuditCreate.mockResolvedValue({});
});

describe("toggleMyActionItemAction", () => {
  it("throws PermissionError for a non-student caller", async () => {
    mockAuth.mockResolvedValue(MENTOR_SESSION);
    await expect(toggleMyActionItemAction("item-1", true)).rejects.toBeInstanceOf(PermissionError);
  });

  it("rejects when action item belongs to another student", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    mockActionItemFindUnique.mockResolvedValueOnce({
      id: "item-1",
      intervention: { studentId: "other-student" },
    });
    const result = await toggleMyActionItemAction("item-1", true);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/own/i);
    }
  });

  it("succeeds when item belongs to the calling student", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    mockActionItemFindUnique.mockResolvedValueOnce({
      id: "item-1",
      intervention: { studentId: "student-1" },
    });
    mockActionItemUpdate.mockResolvedValueOnce({});
    const result = await toggleMyActionItemAction("item-1", true);
    expect(result.ok).toBe(true);
  });
});

describe("markMyAlertReadAction", () => {
  it("rejects alert belonging to another user", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    mockAlertFindUnique.mockResolvedValueOnce({ userId: "other-user" });
    const result = await markMyAlertReadAction("alert-1");
    expect(result.ok).toBe(false);
  });

  it("succeeds for own alert", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    mockAlertFindUnique.mockResolvedValueOnce({ userId: "student-1" });
    mockAlertUpdate.mockResolvedValueOnce({});
    const result = await markMyAlertReadAction("alert-1");
    expect(result.ok).toBe(true);
  });
});

describe("requestMeetingAction", () => {
  it("rejects short messages", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    const result = await requestMeetingAction("hi");
    expect(result.ok).toBe(false);
  });

  it("rejects when student has no mentor", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    // user.findUnique returns no mentorId
    mockUserFindUnique.mockResolvedValueOnce({ mentorId: null, name: "Alice" });
    const result = await requestMeetingAction("I would like to discuss my attendance issue.");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/mentor/i);
    }
  });

  it("creates an alert for the mentor on success", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    // user.findUnique returns mentorId
    mockUserFindUnique.mockResolvedValueOnce({ mentorId: "mentor-1", name: "Alice" });
    mockAlertCreate.mockResolvedValueOnce({ id: "alert-new" });
    const result = await requestMeetingAction("I would like to discuss my attendance issue.");
    expect(result.ok).toBe(true);
    expect(mockAlertCreate).toHaveBeenCalled();
  });
});
