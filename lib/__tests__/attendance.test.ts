import { describe, it, expect } from "vitest";
import { calcLecturesNeeded } from "@/lib/attendance";

describe("calcLecturesNeeded", () => {
  it("returns already=true when already at target", () => {
    const result = calcLecturesNeeded(40, 32, 75);
    expect(result.already).toBe(true);
    expect(result.needed).toBe(0);
  });

  it("returns already=true when above target", () => {
    const result = calcLecturesNeeded(40, 38, 75);
    expect(result.already).toBe(true);
  });

  it("returns needed=4 for a typical case", () => {
    // 28/40 = 70%. Need: n such that (28+n)/(40+n) >= 0.75
    // n >= (0.75*40 - 28)/(1 - 0.75) = (30-28)/0.25 = 8
    const result = calcLecturesNeeded(40, 28, 75);
    expect(result.already).toBe(false);
    expect(result.impossible).toBe(false);
    expect(result.needed).toBe(8);
  });

  it("returns impossible=true when target is 100 and lectures were missed", () => {
    const result = calcLecturesNeeded(10, 8, 100);
    expect(result.impossible).toBe(true);
  });

  it("handles zero lectures held", () => {
    const result = calcLecturesNeeded(0, 0, 75);
    expect(result.needed).toBe(0);
    expect(result.already).toBe(false);
    expect(result.impossible).toBe(false);
  });

  it("handles perfect attendance", () => {
    const result = calcLecturesNeeded(20, 20, 75);
    expect(result.already).toBe(true);
  });
});
