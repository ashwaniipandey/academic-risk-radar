import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@prisma/client";

const { mockAuth, mockPrisma } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    intervention: {
      findUnique: vi.fn(),
    },
    actionItem: {
      findUnique: vi.fn(),
    },
    escalation: {
      findUnique: vi.fn(),
    },
    alert: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    deletionRequest: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    importJob: {
      findUnique: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
    rateLimit: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { PermissionError } from "@/lib/permissions";

// API route handlers
import { GET as adminAuditExportGET } from "@/app/api/admin/audit/export/route";
import { GET as adminImportErrorsGET } from "@/app/api/admin/import/jobs/[id]/errors/route";
import { GET as adminImportTemplateGET } from "@/app/api/admin/import/template/route";
import { GET as adminPrivacyExportGET } from "@/app/api/admin/privacy/export/route";
import { GET as adminReportsGET } from "@/app/api/admin/reports/route";
import { GET as hodReportGET } from "@/app/api/hod/report/route";
import { GET as studentExportGET } from "@/app/api/student/export/route";

// Server actions
import {
  createUserAction,
  editUserAction,
  toggleUserActiveAction,
  resetPasswordAction,
  bulkAssignMentorAction,
  sendUserInviteAction,
  fetchUsers,
  fetchActiveMentors,
  fetchUnassignedStudentsCount,
} from "@/app/admin/users/actions";
import {
  dryRunImportAction,
  executeImportAction,
  saveMappingTemplateAction,
  fetchMappingTemplates,
  deleteBySourceAction,
} from "@/app/admin/import/actions";
import {
  recalculateNowAction,
  simulateRiskAction,
  saveRiskSettingsAction,
  restoreRiskSettingsAction,
} from "@/app/admin/risk/actions";
import {
  createCalendarWindowAction,
  updateCalendarWindowAction,
  deleteCalendarWindowAction,
} from "@/app/admin/calendar/actions";
import { retryRiskJobAction } from "@/app/admin/jobs/actions";
import {
  saveNotificationTemplateAction,
  saveNotificationSettingsAction,
  sendTestEmailToMeAction,
} from "@/app/admin/notifications/actions";
import {
  decideDeletionRequestAction,
  saveRetentionSettingsAction,
  runRetentionCleanupAction,
} from "@/app/admin/privacy/actions";
import {
  sendMentorReminderAction,
  updateEscalationStatusAction,
} from "@/app/hod/actions";
import { markAlertReadAction } from "@/app/mentor/actions";
import {
  createInterventionAction,
  updateInterventionStatusAction,
  addActionItemAction,
  toggleActionItemAction,
  editActionItemAction,
  deleteActionItemAction,
  escalateInterventionAction,
  sendBulkReminderAction,
} from "@/app/mentor/interventions/actions";
import {
  toggleMyActionItemAction,
  requestMeetingAction,
  markMyAlertReadAction,
  requestAccountDeletionAction,
} from "@/app/student/actions";

function setSession(user: {
  id: string;
  role: Role;
  department?: string | null;
  name?: string;
  email?: string;
}) {
  mockAuth.mockResolvedValue({
    user: {
      id: user.id,
      role: user.role,
      department: user.department ?? null,
      name: user.name ?? "Test User",
      email: user.email ?? "test@university.edu",
    },
  });
}

async function expectThrows403(fn: () => Promise<unknown>) {
  try {
    await fn();
    throw new Error("Expected PermissionError(403) to be thrown");
  } catch (err) {
    expect(err).toBeInstanceOf(PermissionError);
    expect((err as PermissionError).status).toBe(403);
  }
}

describe("Permission integration tests across all routes and server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.auditLog.create.mockResolvedValue({});
    mockPrisma.rateLimit.findUnique.mockResolvedValue(null);
    mockPrisma.rateLimit.upsert.mockResolvedValue({});
    mockPrisma.deletionRequest.findFirst.mockResolvedValue(null);
    mockPrisma.deletionRequest.create.mockResolvedValue({ id: "del-1" });
  });

  describe("Mentors and Students receive 403 on ALL /admin and /hod API routes", () => {
    const roles: Role[] = ["MENTOR", "STUDENT"];

    for (const role of roles) {
      it(`${role} gets 403 on all /admin and /hod API route handlers`, async () => {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });

        const req = new Request("http://localhost:3000/api/test");
        const nextReq = {
          url: "http://localhost:3000/api/test",
          nextUrl: new URL("http://localhost:3000/api/test?type=STUDENTS"),
        } as unknown as Parameters<typeof adminImportTemplateGET>[0];

        const responses = await Promise.all([
          adminAuditExportGET(req),
          adminImportErrorsGET(nextReq as never, {
            params: Promise.resolve({ id: "job-1" }),
          }),
          adminImportTemplateGET(nextReq),
          adminPrivacyExportGET(new Request("http://localhost:3000/api/admin/privacy/export?studentId=s1")),
          adminReportsGET(req),
          hodReportGET(),
        ]);

        for (const res of responses) {
          expect(res.status).toBe(403);
        }
      });
    }

    it("Mentor, HOD, and Admin get 403 on /api/student/export", async () => {
      for (const role of ["MENTOR", "HOD", "ADMIN"] as Role[]) {
        setSession({ id: `u-${role}`, role, department: "CSE" });
        const res = await studentExportGET(
          new Request("http://localhost:3000/api/student/export")
        );
        expect(res.status).toBe(403);
      }
    });
  });

  describe("Mentors and Students are blocked from ALL /admin and /hod server actions", () => {
    for (const role of ["MENTOR", "STUDENT"] as Role[]) {
      it(`${role} is denied on all /admin server actions`, async () => {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });

        // Actions returning { ok: false, error: "Unauthorized" }
        const resultActions = await Promise.all([
          createUserAction({}),
          editUserAction({}),
          toggleUserActiveAction("u2", false),
          resetPasswordAction("u2"),
          bulkAssignMentorAction(["s1"], "m1"),
          sendUserInviteAction("u2"),
          dryRunImportAction({ type: "STUDENTS", rows: [], mapping: {} }),
          executeImportAction({ type: "STUDENTS", source: "DEMO", rows: [], mapping: {} }),
          saveMappingTemplateAction({ name: "t", type: "STUDENTS", mapping: {} }),
          deleteBySourceAction({ source: "DEMO", confirmation: "DELETE DEMO" }),
          recalculateNowAction(),
        ]);

        for (const res of resultActions) {
          expect(res.ok).toBe(false);
        }

        const riskInput = {
          attendancePct: 40,
          marksPct: 30,
          assignmentsPct: 20,
          trendPct: 10,
          mediumStart: 40,
          highStart: 70,
          attendanceLimit: 75,
          passMark: 40,
        };

        // Actions throwing PermissionError(403)
        await expectThrows403(() => simulateRiskAction(riskInput));
        await expectThrows403(() => saveRiskSettingsAction(riskInput));
        await expectThrows403(() => restoreRiskSettingsAction("h1"));
        await expectThrows403(() => fetchUsers({}));
        await expectThrows403(() => fetchActiveMentors());
        await expectThrows403(() => fetchUnassignedStudentsCount());
        await expectThrows403(() => fetchMappingTemplates());
        await expectThrows403(() =>
          createCalendarWindowAction({
            name: "Sem 1",
            startDate: "2026-01-01",
            endDate: "2026-05-01",
          })
        );
        await expectThrows403(() =>
          updateCalendarWindowAction({
            id: "c1",
            name: "Sem 1",
            startDate: "2026-01-01",
            endDate: "2026-05-01",
          })
        );
        await expectThrows403(() => deleteCalendarWindowAction("c1"));
        await expectThrows403(() => retryRiskJobAction("job-1"));
        await expectThrows403(() =>
          saveNotificationTemplateAction({
            key: "invite",
            subject: "Hi",
            body: "Body",
          })
        );
        await expectThrows403(() =>
          saveNotificationSettingsAction({
            highRiskAlertEnabled: true,
            digestDay: "Monday",
            digestTime: "08:00",
            reminderHoursBefore: 24,
          })
        );
        await expectThrows403(() => sendTestEmailToMeAction("invite"));
        await expectThrows403(() =>
          decideDeletionRequestAction({
            requestId: "r1",
            decision: "REJECTED",
          })
        );
        await expectThrows403(() =>
          saveRetentionSettingsAction({
            academicRecordMonths: 36,
            auditLogMonths: 24,
            emailLogMonths: 12,
          })
        );
        await expectThrows403(() => runRetentionCleanupAction(true));
      });

      it(`${role} is denied (403) on all /hod server actions`, async () => {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });
        await expectThrows403(() => sendMentorReminderAction("student-1"));
        await expectThrows403(() =>
          updateEscalationStatusAction({
            escalationId: "esc-1",
            status: "ACKNOWLEDGED",
            responseNote: "Noted",
          })
        );
      });
    }
  });

  describe("Cross-mentor isolation: Mentor A cannot access Mentor B's student", () => {
    beforeEach(() => {
      setSession({ id: "mentor-A", role: "MENTOR", department: "CSE" });
      mockPrisma.user.findUnique.mockResolvedValue({
        id: "student-B",
        role: "STUDENT",
        mentorId: "mentor-B",
        department: "CSE",
      });
      mockPrisma.intervention.findUnique.mockResolvedValue({
        id: "iv-B",
        mentorId: "mentor-B",
        studentId: "student-B",
        status: "OPEN",
        student: { name: "Student B", department: "CSE" },
      });
      mockPrisma.actionItem.findUnique.mockResolvedValue({
        id: "ai-B",
        done: false,
        interventionId: "iv-B",
        intervention: { mentorId: "mentor-B", studentId: "student-B" },
      });
      mockPrisma.alert.findUnique.mockResolvedValue({
        id: "alert-B",
        userId: "mentor-B",
      });
    });

    it("denies createInterventionAction for another mentor's student", async () => {
      const res = await createInterventionAction({
        studentId: "student-B",
        type: "ATTENDANCE_COUNSELLING",
        meetingDate: "2026-12-01T10:00:00Z",
        notes: "Private",
        sharedNotes: "Shared",
      });
      expect(res.ok).toBe(false);
    });

    it("denies update, action-item, and escalation actions on another mentor's intervention", async () => {
      const r1 = await updateInterventionStatusAction({
        interventionId: "iv-B",
        status: "IN_PROGRESS",
      });
      const r2 = await addActionItemAction({
        interventionId: "iv-B",
        title: "Task",
        dueDate: "2026-12-05",
      });
      const r3 = await toggleActionItemAction("ai-B", true);
      const r4 = await editActionItemAction({
        id: "ai-B",
        title: "Updated",
        dueDate: "2026-12-06",
      });
      const r5 = await deleteActionItemAction("ai-B");
      const r6 = await escalateInterventionAction({
        interventionId: "iv-B",
        toRole: "HOD",
        reason: "Needs escalation",
      });

      for (const r of [r1, r2, r3, r4, r5, r6]) {
        expect(r.ok).toBe(false);
      }
    });

    it("denies sendBulkReminderAction when targeting another mentor's student", async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      const res = await sendBulkReminderAction({
        studentIds: ["student-B"],
        message: "Please attend",
      });
      expect(res.ok).toBe(false);
    });

    it("denies markAlertReadAction for another mentor's alert", async () => {
      const res = await markAlertReadAction("alert-B");
      expect(res.ok).toBe(false);
    });
  });

  describe("Cross-student isolation: Student A cannot access Student B's data", () => {
    beforeEach(() => {
      setSession({ id: "student-A", role: "STUDENT", department: "CSE" });
    });

    it("denies toggleMyActionItemAction for another student's action item", async () => {
      mockPrisma.actionItem.findUnique.mockResolvedValue({
        id: "ai-B",
        done: false,
        intervention: { studentId: "student-B" },
      });
      const res = await toggleMyActionItemAction("ai-B", true);
      expect(res.ok).toBe(false);
    });

    it("denies markMyAlertReadAction for another student's alert", async () => {
      mockPrisma.alert.findUnique.mockResolvedValue({
        id: "alert-B",
        userId: "student-B",
      });
      const res = await markMyAlertReadAction("alert-B");
      expect(res.ok).toBe(false);
    });

    it("allows student-only actions to scope strictly to session user (never accept studentId param)", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: "student-A",
        name: "Student A",
        mentorId: "mentor-A",
      });
      const res = await requestMeetingAction("Need help");
      expect(res).toBeDefined();
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "student-A" } })
      );
      const delRes = await requestAccountDeletionAction("No longer enrolled");
      expect(delRes).toBeDefined();
    });
  });

  describe("Cross-department isolation: HOD of CSE cannot access ECE students or escalations", () => {
    beforeEach(() => {
      setSession({ id: "hod-cse", role: "HOD", department: "CSE" });
    });

    it("denies sendMentorReminderAction (403) for student in another department", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: "student-ece",
        role: "STUDENT",
        mentorId: "mentor-ece",
        department: "ECE",
      });
      await expectThrows403(() => sendMentorReminderAction("student-ece"));
    });

    it("denies updateEscalationStatusAction (403) for escalation in another department", async () => {
      mockPrisma.escalation.findUnique.mockResolvedValue({
        id: "esc-ece",
        status: "PENDING",
        toRole: "HOD",
        intervention: {
          id: "iv-ece",
          mentorId: "mentor-ece",
          student: { id: "student-ece", name: "ECE Student", department: "ECE" },
        },
      });
      await expectThrows403(() =>
        updateEscalationStatusAction({
          escalationId: "esc-ece",
          status: "ACKNOWLEDGED",
          responseNote: "Checking",
        })
      );
    });
  });
});
