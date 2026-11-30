import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockSettingFindUnique,
  mockInterventionFindMany,
  mockUserFindMany,
  mockAuditCreate,
} = vi.hoisted(() => ({
  mockSettingFindUnique: vi.fn(),
  mockInterventionFindMany: vi.fn(),
  mockUserFindMany: vi.fn(),
  mockAuditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    setting: { findUnique: mockSettingFindUnique },
    intervention: { findMany: mockInterventionFindMany },
    user: { findMany: mockUserFindMany },
    auditLog: { create: mockAuditCreate },
  },
}));

import { getImpactAnalysisData } from "@/lib/impact/queries";
import { DEFAULT_RISK_SETTINGS } from "@/lib/risk/types";
import { PermissionError } from "@/lib/permissions";

beforeEach(() => {
  vi.clearAllMocks();
  mockSettingFindUnique.mockResolvedValue({
    key: "risk.model",
    value: DEFAULT_RISK_SETTINGS,
  });
  mockInterventionFindMany.mockResolvedValue([]);
  mockUserFindMany.mockResolvedValue([]);
  mockAuditCreate.mockResolvedValue({});
});

describe("getImpactAnalysisData permissions", () => {
  it("rejects MENTOR and STUDENT callers with 403", async () => {
    await expect(
      getImpactAnalysisData({ id: "m1", role: "MENTOR", department: "CSE" })
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      getImpactAnalysisData({ id: "s1", role: "STUDENT", department: "CSE" })
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("blocks HOD from querying another department (403)", async () => {
    await expect(
      getImpactAnalysisData(
        { id: "hod-cse", role: "HOD", department: "CSE" },
        { department: "ECE" }
      )
    ).rejects.toMatchObject({ status: 403 });
  });

  it("scopes HOD queries to own department and logs AuditLog", async () => {
    const res = await getImpactAnalysisData({
      id: "hod-cse",
      role: "HOD",
      department: "CSE",
    });

    expect(res.scopeDepartment).toBe("CSE");
    expect(mockInterventionFindMany).toHaveBeenCalledTimes(1);
    const ivWhere = mockInterventionFindMany.mock.calls[0][0].where;
    expect(ivWhere.student.department).toBe("CSE");
    expect(mockAuditCreate).toHaveBeenCalledTimes(1);
  });
});
