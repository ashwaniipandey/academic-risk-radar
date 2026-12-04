import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockActionItemFindUnique,
  mockActionItemUpdate,
  mockAlertFindUnique,
  mockAlertUpdate,
  mockAlertCreate,
  mockUserFindUnique,
  mockStudentProfileUpsert,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockActionItemFindUnique: vi.fn(),
  mockActionItemUpdate: vi.fn(),
  mockAlertFindUnique: vi.fn(),
  mockAlertUpdate: vi.fn(),
  mockAlertCreate: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockStudentProfileUpsert: vi.fn(),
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
    studentProfile: {
      upsert: mockStudentProfileUpsert,
    },
    auditLog: { create: mockAuditCreate },
  },
}));

import {
  toggleMyActionItemAction,
  requestMeetingAction,
  markMyAlertReadAction,
  updateStudentSelfProfile,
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

describe("updateStudentSelfProfile", () => {
  it("throws PermissionError for non-student callers", async () => {
    mockAuth.mockResolvedValue(MENTOR_SESSION);
    await expect(
      updateStudentSelfProfile({ phone: "9876543210" })
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("rejects non-10-digit personal contact numbers", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    const result = await updateStudentSelfProfile({ phone: "12345" });
    expect(result.ok).toBe(false);
    expect(mockStudentProfileUpsert).not.toHaveBeenCalled();
  });

  it("upserts phone, address, permanentAddress, avatarUrl, emergencyContact and logs audit", async () => {
    mockAuth.mockResolvedValue(STUDENT_SESSION);
    mockStudentProfileUpsert.mockResolvedValueOnce({});

    const result = await updateStudentSelfProfile({
      phone: "98765-43210",
      address: "BH-4 Room 312",
      permanentAddress: "Jaipur, Rajasthan",
      avatarUrl: "data:image/png;base64,iVBORw0KGgo=",
      emergencyContactPerson: "Rajesh Sharma",
      emergencyContactPhone: "9811122233",
    });

    expect(result).toEqual({
      ok: true,
      message: "Profile updated successfully.",
    });
    expect(mockStudentProfileUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { studentId: "student-1" },
        update: {
          phone: "9876543210",
          address: "BH-4 Room 312",
          permanentAddress: "Jaipur, Rajasthan",
          avatarUrl: "data:image/png;base64,iVBORw0KGgo=",
          emergencyContact: "Rajesh Sharma (9811122233)",
        },
      })
    );
    expect(mockAuditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorId: "student-1",
          action: "STUDENT_SELF_PROFILE_UPDATED",
        }),
      })
    );
  });
});
