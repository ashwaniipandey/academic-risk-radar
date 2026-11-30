import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockAuth, mockFindUnique, mockCreate, mockUpdate, mockFindMany, mockCount } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockFindUnique: vi.fn(),
  mockCreate: vi.fn(),
  mockUpdate: vi.fn(),
  mockFindMany: vi.fn(),
  mockCount: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mockAuth }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: mockFindUnique,
      create: mockCreate,
      update: mockUpdate,
      findMany: mockFindMany,
      count: mockCount,
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
    },
    auditLog: { create: vi.fn() },
  },
}));
vi.mock("@/lib/password", () => ({
  generateTempPassword: vi.fn().mockResolvedValue({ password: "tmp-pw", hash: "hashed" }),
}));

import {
  createUserAction,
  editUserAction,
  toggleUserActiveAction,
  fetchActiveMentors,
} from "@/app/admin/users/actions";

const ADMIN_SESSION = { user: { id: "admin-1", role: "ADMIN", department: null } };
const MENTOR_SESSION = { user: { id: "mentor-1", role: "MENTOR", department: "CSE" } };
const STUDENT_SESSION = { user: { id: "student-1", role: "STUDENT", department: "CSE" } };

describe("admin/users server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("non-admin cannot create a user", async () => {
    mockAuth.mockResolvedValueOnce(MENTOR_SESSION);
    const result = await createUserAction({
      name: "Test", email: "t@t.com", role: "STUDENT", source: "DEMO",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Unauthorized");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("non-admin cannot edit a user", async () => {
    mockAuth.mockResolvedValueOnce(STUDENT_SESSION);
    const result = await editUserAction({
      id: "some-user", name: "X", role: "STUDENT",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Unauthorized");
  });

  it("admin cannot deactivate themselves", async () => {
    mockAuth.mockResolvedValueOnce(ADMIN_SESSION);
    const result = await toggleUserActiveAction("admin-1", false);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/cannot deactivate/i);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("admin can deactivate another user", async () => {
    mockAuth.mockResolvedValueOnce(ADMIN_SESSION);
    mockUpdate.mockResolvedValueOnce({});
    const result = await toggleUserActiveAction("other-user", false);
    expect(result.ok).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith({
      where: { id: "other-user" },
      data: { active: false },
    });
  });

  it("fetchActiveMentors returns only active MENTORs", async () => {
    mockAuth.mockResolvedValueOnce(ADMIN_SESSION);
    mockFindMany.mockResolvedValueOnce([
      { id: "m1", name: "Dr. Rajan", department: "CSE" },
    ]);
    const mentors = await fetchActiveMentors();
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ role: "MENTOR", active: true }),
      })
    );
    expect(mentors).toHaveLength(1);
    expect(mentors[0].name).toBe("Dr. Rajan");
  });

  it("admin creating a user with STUDENT role and missing mentor fails validation", async () => {
    mockAuth.mockResolvedValueOnce(ADMIN_SESSION);
    const result = await createUserAction({
      name: "Student X",
      email: "sx@uni.edu",
      role: "STUDENT",
      department: "CSE",
      source: "DEMO",
      // mentorId intentionally omitted
    });
    expect(result.ok).toBe(false);
    expect("fieldErrors" in result && result.fieldErrors?.mentorId).toBeTruthy();
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
