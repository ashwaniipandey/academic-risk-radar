import { describe, it, expect } from "vitest";
import { getSuggestion, inferSuggestionType } from "@/lib/suggestions";

describe("getSuggestion", () => {
  it("attendance type returns text with 'attend'", () => {
    const s = getSuggestion("Maths attendance is 62%, below the 75% limit", "attendance");
    expect(s.toLowerCase()).toContain("attend");
  });

  it("marks type returns text with 'tutor'", () => {
    const s = getSuggestion("Marks in Physics dropped below 40", "marks");
    expect(s.toLowerCase()).toContain("tutor");
  });

  it("assignments type returns text about submitting", () => {
    const s = getSuggestion("Assignment rate is low", "assignments");
    expect(s.toLowerCase()).toContain("submit");
  });

  it("trend type returns text about study plan or mentor", () => {
    const s = getSuggestion("Score dropped from 68 to 51", "trend");
    expect(s.toLowerCase()).toMatch(/study plan|mentor/);
  });
});

describe("inferSuggestionType", () => {
  it("infers attendance from 'attendance is 62%'", () => {
    expect(inferSuggestionType("Maths attendance is 62%")).toBe("attendance");
  });

  it("infers marks from 'marks dropped'", () => {
    expect(inferSuggestionType("Marks dropped from 68 to 51")).toBe("marks");
  });

  it("infers assignments from 'assignment rate'", () => {
    expect(inferSuggestionType("Assignment rate for Physics is 40%")).toBe("assignments");
  });

  it("infers trend from 'declined'", () => {
    expect(inferSuggestionType("Score declined this month")).toBe("trend");
  });
});
