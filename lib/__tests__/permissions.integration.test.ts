import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "@prisma/client";

const { mockAuth, mockPrisma } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPrisma: {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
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
    enrollment: {
      findFirst: vi.fn(),
    },
    meetingRequest: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    academicRecord: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    disciplineRecord: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    studentTask: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    facultyNote: {
      create: vi.fn(),
    },
    studentProfile: {
      findFirst: vi.fn(),
      upsert: vi.fn(),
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
import { GET as studentReportGET } from "@/app/api/students/[id]/report/route";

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
  hodCreateDisciplineRecordAction,
  hodUpdateDisciplineStatusAction,
  hodAssignTaskAction,
  hodAddFacultyNoteAction,
} from "@/app/hod/actions";
import { markAlertReadAction } from "@/app/mentor/actions";
import {
  mentorAssignTaskAction,
  mentorAddFacultyNoteAction,
  mentorUpdateStudentProfileAction,
} from "@/app/mentor/students/[id]/mentor-ums-actions";
import { respondMentorMeetingRequestAction } from "@/app/mentor/meetings/actions";
import { respondHodMeetingRequestAction } from "@/app/hod/meetings/actions";
import {
  createMeetingRequestAction,
  updateMyTaskStatusAction,
} from "@/app/student/actions";
import {
  recordAcademicUpdateAction,
  createDisciplineRecordAction,
  updateDisciplineStatusAction,
  createStudentTaskAction,
  createFacultyNoteAction,
} from "@/app/teacher/actions";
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

  describe("Mentors, Teachers, and Students receive 403 on ALL /admin and /hod API routes", () => {
    const roles: Role[] = ["MENTOR", "TEACHER", "STUDENT"];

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

    it("Mentor, Teacher, HOD, and Admin get 403 on /api/student/export", async () => {
      for (const role of ["MENTOR", "TEACHER", "HOD", "ADMIN"] as Role[]) {
        setSession({ id: `u-${role}`, role, department: "CSE" });
        const res = await studentExportGET(
          new Request("http://localhost:3000/api/student/export")
        );
        expect(res.status).toBe(403);
      }
    });
  });

  describe("Mentors, Teachers, and Students are blocked from ALL /admin and /hod server actions", () => {
    for (const role of ["MENTOR", "TEACHER", "STUDENT"] as Role[]) {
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

  describe("Student A-to-Z PDF report route /api/students/[id]/report isolation", () => {
    const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
    const req = () => new Request("http://localhost:3000/api/students/target/report");

    it("returns 403 for cross-mentor, cross-student, cross-department HOD, and unassigned cross-department Teacher", async () => {
      // 1. Cross-mentor
      setSession({ id: "mentor-A", role: "MENTOR", department: "CSE" });
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-B",
        department: "CSE",
      });
      const rMentor = await studentReportGET(req(), ctx("student-B"));
      expect(rMentor.status).toBe(403);

      // 2. Cross-student
      setSession({ id: "student-A", role: "STUDENT", department: "CSE" });
      const rStudent = await studentReportGET(req(), ctx("student-B"));
      expect(rStudent.status).toBe(403);

      // 3. Cross-department HOD
      setSession({ id: "hod-cse", role: "HOD", department: "CSE" });
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-ece",
        department: "ECE",
      });
      const rHod = await studentReportGET(req(), ctx("student-ece"));
      expect(rHod.status).toBe(403);

      // 4. Unassigned cross-department Teacher
      setSession({ id: "teacher-cse", role: "TEACHER", department: "CSE" });
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        role: "STUDENT",
        mentorId: "mentor-ece",
        department: "ECE",
      });
      mockPrisma.enrollment.findFirst.mockResolvedValueOnce(null);
      const rTeacher = await studentReportGET(req(), ctx("student-ece"));
      expect(rTeacher.status).toBe(403);
    });
  });

  describe("Meeting request ownership & department isolation", () => {
    it("blocks Mentor A (403) from responding to Mentor B's meeting request", async () => {
      setSession({ id: "mentor-A", role: "MENTOR", department: "CSE" });
      mockPrisma.meetingRequest.findUnique.mockResolvedValueOnce({
        id: "req-mentor-b",
        studentId: "student-B",
        targetUserId: "mentor-B",
        targetRole: "MENTOR",
        topic: "Attendance Recovery",
      });

      await expectThrows403(() =>
        respondMentorMeetingRequestAction({
          requestId: "req-mentor-b",
          status: "APPROVED",
          scheduledDate: "2026-12-06T10:00",
        })
      );
    });

    it("blocks CSE HOD (403) from responding to ECE or another HOD's meeting request", async () => {
      setSession({ id: "hod-cse", role: "HOD", department: "CSE" });
      mockPrisma.meetingRequest.findUnique.mockResolvedValueOnce({
        id: "req-ece",
        studentId: "student-ece",
        targetUserId: "hod-cse",
        targetRole: "HOD",
        topic: "CA / Exam Guidance",
        student: { department: "ECE" },
      });

      await expectThrows403(() =>
        respondHodMeetingRequestAction({
          requestId: "req-ece",
          status: "APPROVED",
          scheduledDate: "2026-12-06T11:00",
        })
      );

      mockPrisma.meetingRequest.findUnique.mockResolvedValueOnce({
        id: "req-other-hod",
        studentId: "student-cse",
        targetUserId: "hod-other",
        targetRole: "HOD",
        topic: "CA / Exam Guidance",
        student: { department: "CSE" },
      });

      await expectThrows403(() =>
        respondHodMeetingRequestAction({
          requestId: "req-other-hod",
          status: "DECLINED",
        })
      );
    });

    it("blocks STUDENT and TEACHER (403) from responding to mentor/HOD meeting requests", async () => {
      for (const role of ["STUDENT", "TEACHER"] as const) {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });

        await expectThrows403(() =>
          respondMentorMeetingRequestAction({
            requestId: "req-1",
            status: "COMPLETED",
          })
        );

        await expectThrows403(() =>
          respondHodMeetingRequestAction({
            requestId: "req-1",
            status: "COMPLETED",
          })
        );
      }
    });

    it("blocks non-STUDENT roles (403) from calling createMeetingRequestAction", async () => {
      for (const role of ["MENTOR", "TEACHER", "HOD", "ADMIN"] as const) {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });
        await expectThrows403(() =>
          createMeetingRequestAction({
            targetRole: "MENTOR",
            topic: "Test Topic",
            message: "Should be rejected by RBAC",
          })
        );
      }
    });
  });

  describe("Teacher portal actions RBAC & scope isolation", () => {
    it("blocks STUDENT, MENTOR, and HOD (403) from calling any app/teacher/actions server action", async () => {
      for (const role of ["STUDENT", "MENTOR", "HOD"] as const) {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });

        await expectThrows403(() =>
          recordAcademicUpdateAction({
            studentId: "stu-1",
            subjectId: "sub-1",
            period: "2026-11",
            lecturesHeld: 10,
            lecturesAttended: 8,
            internalMarks: 70,
            maxMarks: 100,
            assignmentsSubmitted: 2,
            assignmentsTotal: 2,
          })
        );

        await expectThrows403(() =>
          createDisciplineRecordAction({
            studentId: "stu-1",
            category: "UMC",
            severity: "HIGH",
            title: "Test UMC",
            description: "Attempted unauthorized entry",
          })
        );

        await expectThrows403(() =>
          updateDisciplineStatusAction({
            recordId: "disc-1",
            status: "RESOLVED",
          })
        );

        await expectThrows403(() =>
          createStudentTaskAction({
            studentId: "stu-1",
            title: "Remedial Assignment",
            dueDate: "2026-12-10",
          })
        );

        await expectThrows403(() =>
          createFacultyNoteAction({
            studentId: "stu-1",
            visibility: "MENTOR_AND_HOD",
            title: "Attention Needed",
            content: "Falling behind in practical labs.",
          })
        );
      }
    });

    it("blocks a CSE TEACHER (403) from updating attendance, logging UMC, assigning a task, or adding a note for an unassigned ECE student", async () => {
      setSession({ id: "teacher-cse", role: "TEACHER", department: "CSE" });

      const setupCrossDeptStudent = () => {
        mockPrisma.user.findUnique.mockResolvedValueOnce({
          role: "STUDENT",
          mentorId: "mentor-ece",
          department: "ECE",
        });
        mockPrisma.enrollment.findFirst.mockResolvedValueOnce(null);
      };

      setupCrossDeptStudent();
      await expectThrows403(() =>
        recordAcademicUpdateAction({
          studentId: "student-ece",
          subjectId: "sub-ece",
          period: "2026-11",
          lecturesHeld: 12,
          lecturesAttended: 9,
          internalMarks: 65,
          maxMarks: 100,
          assignmentsSubmitted: 1,
          assignmentsTotal: 2,
        })
      );

      setupCrossDeptStudent();
      await expectThrows403(() =>
        createDisciplineRecordAction({
          studentId: "student-ece",
          category: "UMC",
          severity: "CRITICAL",
          title: "Unauthorized Case",
          description: "Should fail cross-department check",
        })
      );

      setupCrossDeptStudent();
      await expectThrows403(() =>
        createStudentTaskAction({
          studentId: "student-ece",
          title: "Cross-dept task",
          dueDate: "2026-12-12",
        })
      );

      setupCrossDeptStudent();
      await expectThrows403(() =>
        createFacultyNoteAction({
          studentId: "student-ece",
          visibility: "FACULTY_ONLY",
          title: "Cross-dept note",
          content: "Should fail cross-department check",
        })
      );
    });
  });

  describe("Part 6 UMS actions RBAC & ownership isolation", () => {
    it("blocks Student A (403) from updating Student B's StudentTask", async () => {
      setSession({ id: "student-A", role: "STUDENT", department: "CSE" });
      mockPrisma.studentTask.findUnique.mockResolvedValueOnce({
        id: "task-b",
        studentId: "student-B",
        assignedById: "teacher-1",
        title: "Lab Submission",
        status: "PENDING",
        student: { name: "Student B" },
      });

      await expectThrows403(() =>
        updateMyTaskStatusAction({ taskId: "task-b", status: "COMPLETED" })
      );
      expect(mockPrisma.studentTask.update).not.toHaveBeenCalled();
    });

    it("blocks Mentor A (403) from mentorAssignTaskAction, mentorAddFacultyNoteAction, and mentorUpdateStudentProfileAction on Mentor B's student", async () => {
      setSession({ id: "mentor-A", role: "MENTOR", department: "CSE" });

      const setupOtherMentee = () => {
        mockPrisma.user.findUnique.mockResolvedValueOnce({
          role: "STUDENT",
          mentorId: "mentor-B",
          department: "CSE",
        });
      };

      setupOtherMentee();
      await expectThrows403(() =>
        mentorAssignTaskAction({
          studentId: "student-B",
          title: "Submit report",
          dueDate: "2026-12-10",
        })
      );

      setupOtherMentee();
      await expectThrows403(() =>
        mentorAddFacultyNoteAction({
          studentId: "student-B",
          visibility: "MENTOR_AND_HOD",
          title: "Check-in note",
          content: "Should be denied for unassigned mentor.",
        })
      );

      setupOtherMentee();
      await expectThrows403(() =>
        mentorUpdateStudentProfileAction({
          studentId: "student-B",
          residenceType: "HOSTELLER",
          hostelName: "BH-1",
        })
      );
    });

    it("blocks CSE HOD (403) from HOD discipline, task, and note actions on an ECE student", async () => {
      setSession({ id: "hod-cse", role: "HOD", department: "CSE" });

      const setupEceStudent = () => {
        mockPrisma.user.findUnique.mockResolvedValueOnce({
          role: "STUDENT",
          mentorId: "mentor-ece",
          department: "ECE",
        });
      };

      setupEceStudent();
      await expectThrows403(() =>
        hodCreateDisciplineRecordAction({
          studentId: "student-ece",
          category: "UMC",
          severity: "HIGH",
          title: "Cross-dept UMC",
          description: "Must be rejected for ECE student.",
        })
      );

      mockPrisma.disciplineRecord.findUnique.mockResolvedValueOnce({
        id: "disc-ece",
        studentId: "student-ece",
        reportedById: "teacher-ece",
        title: "Lab misconduct",
        student: {
          id: "student-ece",
          name: "ECE Student",
          mentorId: "mentor-ece",
          department: "ECE",
        },
      });
      setupEceStudent();
      await expectThrows403(() =>
        hodUpdateDisciplineStatusAction({
          recordId: "disc-ece",
          status: "RESOLVED",
        })
      );

      setupEceStudent();
      await expectThrows403(() =>
        hodAssignTaskAction({
          studentId: "student-ece",
          title: "Cross-dept task",
          dueDate: "2026-12-15",
        })
      );

      setupEceStudent();
      await expectThrows403(() =>
        hodAddFacultyNoteAction({
          studentId: "student-ece",
          visibility: "MENTOR_AND_HOD",
          title: "Cross-dept note",
          content: "Must be rejected for ECE student.",
        })
      );
    });

    it("blocks STUDENT and TEACHER (403) from calling HOD discipline, task, and note actions", async () => {
      for (const role of ["STUDENT", "TEACHER"] as const) {
        setSession({ id: `${role.toLowerCase()}-1`, role, department: "CSE" });

        await expectThrows403(() =>
          hodCreateDisciplineRecordAction({
            studentId: "stu-1",
            category: "UMC",
            severity: "HIGH",
            title: "Blocked",
            description: "Role is not HOD.",
          })
        );

        await expectThrows403(() =>
          hodUpdateDisciplineStatusAction({
            recordId: "disc-1",
            status: "RESOLVED",
          })
        );

        await expectThrows403(() =>
          hodAssignTaskAction({
            studentId: "stu-1",
            title: "Blocked task",
            dueDate: "2026-12-15",
          })
        );

        await expectThrows403(() =>
          hodAddFacultyNoteAction({
            studentId: "stu-1",
            visibility: "FACULTY_ONLY",
            title: "Blocked note",
            content: "Role is not HOD.",
          })
        );
      }
    });
  });
});
