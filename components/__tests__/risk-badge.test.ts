import { describe, expect, it } from "vitest";
import { RISK_CONFIG, type RiskLevel } from "@/components/risk-badge";
import { cn } from "@/lib/utils";

describe("Design System", () => {
  it("defines explicit text labels and colour classes for all three risk levels", () => {
    const levels: RiskLevel[] = ["LOW", "MEDIUM", "HIGH"];
    for (const level of levels) {
      expect(RISK_CONFIG[level].label).toMatch(/Risk$/);
      expect(RISK_CONFIG[level].className.length).toBeGreaterThan(0);
    }
    expect(RISK_CONFIG.LOW.label).toBe("Low Risk");
    expect(RISK_CONFIG.MEDIUM.label).toBe("Medium Risk");
    expect(RISK_CONFIG.HIGH.label).toBe("High Risk");
  });

  it("merges Tailwind classes cleanly via cn", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
