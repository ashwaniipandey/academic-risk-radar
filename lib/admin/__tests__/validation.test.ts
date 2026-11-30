import { describe, expect, it } from "vitest";
import {
  computeValidationMetrics,
  type ValidationPair,
} from "@/lib/admin/validation";

describe("computeValidationMetrics", () => {
  it("returns insufficient=true when fewer than 30 outcomes exist", () => {
    const pairs: ValidationPair[] = Array.from({ length: 29 }, (_, i) => ({
      studentId: `s-${i}`,
      predictedLevel: "HIGH",
      actualResult: "FAIL",
    }));

    const res = computeValidationMetrics(pairs);
    expect(res.insufficient).toBe(true);
    expect(res.precision).toBeNull();
    expect(res.recall).toBeNull();
    expect(res.falseAlarmRate).toBeNull();
  });

  it("computes precision, recall, false-alarm rate, and confusion matrix on a 30-case example", () => {
    // TP = 8 (HIGH + FAIL/DROPOUT)
    // FP = 2 (HIGH + PASS)
    // FN = 2 (LOW/MEDIUM + FAIL/DROPOUT)
    // TN = 18 (LOW/MEDIUM + PASS)
    // Precision = 8 / (8 + 2) = 0.8
    // Recall = 8 / (8 + 2) = 0.8
    // False-alarm rate = 2 / (2 + 18) = 0.1
    const pairs: ValidationPair[] = [
      ...Array.from({ length: 6 }, (_, i) => ({
        studentId: `tp-f-${i}`,
        predictedLevel: "HIGH" as const,
        actualResult: "FAIL" as const,
      })),
      ...Array.from({ length: 2 }, (_, i) => ({
        studentId: `tp-d-${i}`,
        predictedLevel: "HIGH" as const,
        actualResult: "DROPOUT" as const,
      })),
      ...Array.from({ length: 2 }, (_, i) => ({
        studentId: `fp-${i}`,
        predictedLevel: "HIGH" as const,
        actualResult: "PASS" as const,
      })),
      ...Array.from({ length: 2 }, (_, i) => ({
        studentId: `fn-${i}`,
        predictedLevel: "MEDIUM" as const,
        actualResult: "FAIL" as const,
      })),
      ...Array.from({ length: 18 }, (_, i) => ({
        studentId: `tn-${i}`,
        predictedLevel: "LOW" as const,
        actualResult: "PASS" as const,
      })),
    ];

    const res = computeValidationMetrics(pairs);
    expect(res.insufficient).toBe(false);
    expect(res.tp).toBe(8);
    expect(res.fp).toBe(2);
    expect(res.fn).toBe(2);
    expect(res.tn).toBe(18);
    expect(res.precision).toBe(0.8);
    expect(res.recall).toBe(0.8);
    expect(res.falseAlarmRate).toBe(0.1);
  });
});
