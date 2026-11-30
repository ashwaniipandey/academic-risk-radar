import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth } = vi.hoisted(() => ({ mockAuth: vi.fn() }));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    importJob: { create: vi.fn() },
    auditLog: { create: vi.fn() },
    setting: { findUnique: vi.fn(), upsert: vi.fn() },
  },
}));

import {
  deleteBySourceAction,
  dryRunImportAction,
  executeImportAction,
} from "@/app/admin/import/actions";

describe("admin/import authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks non-admin from running dry-run, executeImport, or deleteBySource", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "mentor-1", role: "MENTOR", department: "CSE" },
    });

    const dry = await dryRunImportAction({
      type: "STUDENTS",
      rows: [],
      mapping: {},
    });
    expect(dry).toEqual({ ok: false, error: "Unauthorized" });

    const exec = await executeImportAction({
      type: "STUDENTS",
      source: "DEMO",
      rows: [],
      mapping: {},
    });
    expect(exec).toEqual({ ok: false, error: "Unauthorized" });

    const del = await deleteBySourceAction({
      source: "DEMO",
      confirmation: "DEMO",
    });
    expect(del).toEqual({ ok: false, error: "Unauthorized" });
  });
});
