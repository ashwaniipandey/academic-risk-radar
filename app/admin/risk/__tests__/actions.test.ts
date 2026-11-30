import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockSettingFindUnique,
  mockSettingUpsert,
  mockSettingCreate,
  mockSettingHistoryCreate,
  mockSettingHistoryFindUnique,
  mockUserFindMany,
  mockRiskScoreCreate,
  mockJobRunCreate,
  mockJobRunFindUnique,
  mockJobRunUpdate,
  mockAuditCreate,
  mockAuditFindMany,
  mockCalendarFindMany,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockSettingFindUnique: vi.fn(),
  mockSettingUpsert: vi.fn(),
  mockSettingCreate: vi.fn(),
  mockSettingHistoryCreate: vi.fn(),
  mockSettingHistoryFindUnique: vi.fn(),
  mockUserFindMany: vi.fn(),
  mockRiskScoreCreate: vi.fn(),
  mockJobRunCreate: vi.fn(),
  mockJobRunFindUnique: vi.fn(),
  mockJobRunUpdate: vi.fn(),
  mockAuditCreate: vi.fn(),
  mockAuditFindMany: vi.fn(),
  mockCalendarFindMany: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    setting: {
      findUnique: mockSettingFindUnique,
      upsert: mockSettingUpsert,
      create: mockSettingCreate,
    },
    settingHistory: {
      create: mockSettingHistoryCreate,
      findUnique: mockSettingHistoryFindUnique,
    },
    user: { findMany: mockUserFindMany, findUnique: vi.fn() },
    riskScore: { create: mockRiskScoreCreate },
    jobRun: {
      create: mockJobRunCreate,
      findUnique: mockJobRunFindUnique,
      update: mockJobRunUpdate,
    },
    auditLog: { create: mockAuditCreate, findMany: mockAuditFindMany },
    academicCalendar: { findMany: mockCalendarFindMany },
  },
}));

import {
  recalculateNowAction,
  restoreRiskSettingsAction,
  saveRiskSettingsAction,
  simulateRiskAction,
} from "@/app/admin/risk/actions";
import { retryRiskJobAction } from "@/app/admin/jobs/actions";
import { createCalendarWindowAction } from "@/app/admin/calendar/actions";
import { GET as auditExportGet } from "@/app/api/admin/audit/export/route";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import { DEFAULT_RISK_SETTINGS } from "@/lib/risk/types";

const ADMIN_SESSION = { user: { id: "admin-1", role: "ADMIN", department: null, name: "Admin" } };
const HOD_SESSION = { user: { id: "hod-1", role: "HOD", department: "CSE", name: "HOD" } };

beforeEach(() => {
  vi.clearAllMocks();
  mockSettingFindUnique.mockResolvedValue({
    key: "risk.model",
    value: DEFAULT_RISK_SETTINGS,
  });
  mockAuditCreate.mockResolvedValue({});
  mockUserFindMany.mockResolvedValue([]);
});

describe("Admin panel part A actions & permissions", () => {
  it("what-if simulation does not write to Setting, SettingHistory, RiskScore, or JobRun", async () => {
    mockAuth.mockResolvedValue(ADMIN_SESSION);
    mockUserFindMany.mockResolvedValueOnce([
      {
        id: "s1",
        name: "Alice",
        riskScores: [{ level: "LOW", score: 20 }],
        academicRecords: [
          {
            period: "2026-10",
            attendancePct: 50,
            internalMarks: 30,
            assignmentsSubmitted: 1,
            assignmentsTotal: 5,
            subject: { name: "Math", code: "M101" },
          },
        ],
      },
    ]);

    const res = await simulateRiskAction({
      attendancePct: 40,
      marksPct: 30,
      assignmentsPct: 15,
      trendPct: 15,
      mediumStart: 30,
      highStart: 60,
      attendanceLimit: 75,
      passMark: 40,
    });

    expect(res.ok).toBe(true);
    expect(mockSettingUpsert).not.toHaveBeenCalled();
    expect(mockSettingHistoryCreate).not.toHaveBeenCalled();
    expect(mockRiskScoreCreate).not.toHaveBeenCalled();
    expect(mockJobRunCreate).not.toHaveBeenCalled();
  });

  it("save creates SettingHistory and increments version; restore restores old settings", async () => {
    mockAuth.mockResolvedValue(ADMIN_SESSION);
    mockSettingHistoryCreate.mockResolvedValue({});
    mockSettingUpsert.mockResolvedValue({});

    const saveRes = await saveRiskSettingsAction({
      attendancePct: 40,
      marksPct: 30,
      assignmentsPct: 20,
      trendPct: 10,
      mediumStart: 35,
      highStart: 65,
      attendanceLimit: 75,
      passMark: 40,
    });

    expect(saveRes).toEqual({ ok: true, newVersion: 2 });
    expect(mockSettingHistoryCreate).toHaveBeenCalledTimes(1);
    expect(mockSettingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { key: "risk.model" },
        update: expect.objectContaining({
          value: expect.objectContaining({ version: 2 }),
        }),
      })
    );

    // Now test restore
    mockSettingFindUnique.mockResolvedValueOnce({
      key: "risk.model",
      value: { ...DEFAULT_RISK_SETTINGS, version: 2 },
    });
    mockSettingHistoryFindUnique.mockResolvedValueOnce({
      id: "hist-1",
      key: "risk.model",
      value: DEFAULT_RISK_SETTINGS,
    });

    const restoreRes = await restoreRiskSettingsAction("hist-1");
    expect(restoreRes).toEqual({ ok: true, newVersion: 3 });
    expect(mockSettingHistoryCreate).toHaveBeenCalledTimes(2);
    expect(mockSettingUpsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          value: expect.objectContaining({
            version: 3,
            weights: DEFAULT_RISK_SETTINGS.weights,
          }),
        }),
      })
    );
  });

  it("returns 403 for non-admin on all admin actions and audit export", async () => {
    mockAuth.mockResolvedValue(HOD_SESSION);

    await expect(
      simulateRiskAction({
        attendancePct: 35,
        marksPct: 30,
        assignmentsPct: 20,
        trendPct: 15,
        mediumStart: 35,
        highStart: 65,
        attendanceLimit: 75,
        passMark: 40,
      })
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      saveRiskSettingsAction({
        attendancePct: 35,
        marksPct: 30,
        assignmentsPct: 20,
        trendPct: 15,
        mediumStart: 35,
        highStart: 65,
        attendanceLimit: 75,
        passMark: 40,
      })
    ).rejects.toMatchObject({ status: 403 });

    await expect(restoreRiskSettingsAction("h1")).rejects.toMatchObject({
      status: 403,
    });
    await expect(retryRiskJobAction("j1")).rejects.toMatchObject({ status: 403 });
    await expect(
      createCalendarWindowAction({
        name: "Fall",
        startDate: "2026-08-01",
        endDate: "2026-12-01",
      })
    ).rejects.toMatchObject({ status: 403 });

    const exportRes = await auditExportGet(
      new Request("http://localhost/api/admin/audit/export")
    );
    expect(exportRes.status).toBe(403);
  });

  it("save thresholds 30/50 then read settings back and get 30/50", async () => {
    mockAuth.mockResolvedValue(ADMIN_SESSION);
    let storedSetting: { key: string; value: unknown } = {
      key: "risk.model",
      value: DEFAULT_RISK_SETTINGS,
    };
    mockSettingFindUnique.mockImplementation(async () => storedSetting);
    mockSettingUpsert.mockImplementation(async ({ update, create }: { update: { value: unknown }; create: { value: unknown } }) => {
      storedSetting = { key: "risk.model", value: update?.value ?? create?.value };
      return storedSetting;
    });

    const res = await saveRiskSettingsAction({
      attendancePct: 35,
      marksPct: 30,
      assignmentsPct: 20,
      trendPct: 15,
      mediumStart: 30,
      highStart: 50,
      attendanceLimit: 75,
      passMark: 40,
    });

    expect(res.ok).toBe(true);
    const settings = await getOrCreateRiskSettings();
    expect(settings.thresholds.lowMax).toBe(30);
    expect(settings.thresholds.mediumMax).toBe(50);
  });

  it("calling the 'ensure defaults' function when a row exists does not change it", async () => {
    const customSettings = {
      version: 5,
      weights: { attendance: 0.4, marks: 0.3, assignments: 0.2, trend: 0.1 },
      thresholds: { lowMax: 30, mediumMax: 50 },
      limits: { attendancePct: 80, passMarksPct: 45 },
    };
    mockSettingFindUnique.mockResolvedValue({
      key: "risk.model",
      value: customSettings,
    });

    const settings = await getOrCreateRiskSettings();
    expect(settings).toEqual(customSettings);
    expect(mockSettingCreate).not.toHaveBeenCalled();
    expect(mockSettingUpsert).not.toHaveBeenCalled();
  });

  it("recalculating after save keeps the saved values", async () => {
    mockAuth.mockResolvedValue(ADMIN_SESSION);
    const customSettings = {
      version: 2,
      weights: { attendance: 0.35, marks: 0.3, assignments: 0.2, trend: 0.15 },
      thresholds: { lowMax: 30, mediumMax: 50 },
      limits: { attendancePct: 75, passMarksPct: 40 },
    };
    let storedSetting: { key: string; value: unknown } = {
      key: "risk.model",
      value: customSettings,
    };
    mockSettingFindUnique.mockImplementation(async () => storedSetting);
    mockSettingUpsert.mockImplementation(async ({ update, create }: { update: { value: unknown }; create: { value: unknown } }) => {
      storedSetting = { key: "risk.model", value: update?.value ?? create?.value };
      return storedSetting;
    });

    mockUserFindMany.mockResolvedValue([
      {
        id: "student-1",
        name: "Test Student",
        role: "STUDENT",
        active: true,
        academicRecords: [
          {
            period: "2026-10",
            attendancePct: 80,
            internalMarks: 60,
            assignmentsSubmitted: 4,
            assignmentsTotal: 5,
            subject: { name: "CS101", code: "CS101" },
          },
        ],
      },
    ]);
    mockJobRunCreate.mockResolvedValue({ id: "job-1" });
    mockJobRunUpdate.mockResolvedValue({});
    mockCalendarFindMany.mockResolvedValue([]);

    const recalcRes = await recalculateNowAction();
    expect(recalcRes.ok).toBe(true);

    const currentSettings = await getOrCreateRiskSettings();
    expect(currentSettings.thresholds.lowMax).toBe(30);
    expect(currentSettings.thresholds.mediumMax).toBe(50);
    expect(currentSettings.version).toBe(2);
  });
});
