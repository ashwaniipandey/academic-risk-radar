import { describe, expect, it } from "vitest";
import {
  CalendarWindowSchema,
  hasCalendarOverlap,
} from "@/lib/admin/calendar";

describe("CalendarWindowSchema & hasCalendarOverlap", () => {
  it("rejects endDate <= startDate", () => {
    const res = CalendarWindowSchema.safeParse({
      name: "Fall 2026",
      startDate: "2026-09-01",
      endDate: "2026-08-15",
    });
    expect(res.success).toBe(false);
  });

  it("detects overlapping windows and ignores excluded id", () => {
    const existing = [
      {
        id: "w1",
        startDate: new Date("2026-08-01"),
        endDate: new Date("2026-12-15"),
      },
    ];

    expect(
      hasCalendarOverlap(existing, new Date("2026-11-01"), new Date("2027-01-15"))
    ).toBe(true);

    expect(
      hasCalendarOverlap(existing, new Date("2027-01-01"), new Date("2027-05-01"))
    ).toBe(false);

    // Editing w1 itself should not conflict with w1
    expect(
      hasCalendarOverlap(
        existing,
        new Date("2026-08-05"),
        new Date("2026-12-20"),
        "w1"
      )
    ).toBe(false);
  });
});
