import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockUserFindUnique,
  mockEscalationFindUnique,
  mockEscalationUpdate,
  mockAlertCreate,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockUserFindUnique: vi.fn(),
  mockEscalationFindUnique: vi.fn(),
  mockEscalationUpdate: vi.fn(),
  mockAlertCreate: vi.fn(),
  mockAuditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mockUserFindUnique },
    escalation: {
      findUnique: mockEscalationFindUnique,
      update: mockEscalationUpdate,
    },
    alert: { create: mockAlertCreate },
    auditLog: { create: mockAuditCreate },
  },
}));

import {
  sendMentorReminderAction,
  updateEscalationStatusAction,
} from "@/app/hod/actions";
import { getHodStudentDetail } from "@/lib/hod/queries";
import { PermissionError } from "@/lib/permissions";

const HOD_CSE_SESSION = {
  user: { id: "hod-cse", role: "HOD", department: "CSE", name: "HOD CSE" },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockAuditCreate.mockResolvedValue({});
});

describe("HOD department isolation", () => {
  it("throws 403 when HOD views a student from another department", async () => {
    // canViewStudent queries user.findUnique
    mockUserFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "m-ece",
      department: "ECE",
    });

    await expect(
      getHodStudentDetail(
        { id: "hod-cse", role: "HOD", department: "CSE" },
        "student-ece"
      )
    ).rejects.toMatchObject({ status: 403 });
  });

  it("throws 403 when HOD sends a reminder for another department's student", async () => {
    mockAuth.mockResolvedValue(HOD_CSE_SESSION);
    mockUserFindUnique.mockResolvedValueOnce({
      role: "STUDENT",
      mentorId: "m-ece",
      department: "ECE",
    });

    await expect(sendMentorReminderAction("student-ece")).rejects.toBeInstanceOf(
      PermissionError
    );
  });

  it("throws 403 when HOD updates an escalation from another department", async () => {
    mockAuth.mockResolvedValue(HOD_CSE_SESSION);
    mockEscalationFindUnique.mockResolvedValueOnce({
      id: "esc-1",
      status: "PENDING",
      toRole: "HOD",
      intervention: {
        id: "iv-1",
        mentorId: "m-ece",
        student: { id: "s-ece", name: "Eve", department: "ECE" },
      },
    });

    await expect(
      updateEscalationStatusAction({
        escalationId: "esc-1",
        status: "ACKNOWLEDGED",
        responseNote: "Noting this.",
      })
    ).rejects.toMatchObject({ status: 403 });
  });

  it("updates escalation status and notifies mentor for own department", async () => {
    mockAuth.mockResolvedValue(HOD_CSE_SESSION);
    mockEscalationFindUnique.mockResolvedValueOnce({
      id: "esc-2",
      status: "PENDING",
      toRole: "HOD",
      intervention: {
        id: "iv-2",
        mentorId: "m-cse",
        student: { id: "s-cse", name: "Alice", department: "CSE" },
      },
    });
    mockEscalationUpdate.mockResolvedValueOnce({});
    mockAlertCreate.mockResolvedValueOnce({});

    const res = await updateEscalationStatusAction({
      escalationId: "esc-2",
      status: "RESOLVED",
      responseNote: "Discussed with student and parent.",
    });

    expect(res.ok).toBe(true);
    expect(mockEscalationUpdate).toHaveBeenCalledWith({
      where: { id: "esc-2" },
      data: { status: "RESOLVED" },
    });
    expect(mockAlertCreate).toHaveBeenCalledTimes(1);
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
  });
});
