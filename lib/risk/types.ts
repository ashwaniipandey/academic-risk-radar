import type { RiskLevel } from "@prisma/client";

export interface RiskModelSettings {
  version: number;
  weights: {
    attendance: number;
    marks: number;
    assignments: number;
    trend: number;
  };
  thresholds: {
    lowMax: number;
    mediumMax: number;
  };
  limits: {
    attendancePct: number;
    passMarksPct: number;
  };
}

export const DEFAULT_RISK_SETTINGS: RiskModelSettings = {
  version: 1,
  weights: {
    attendance: 0.35,
    marks: 0.30,
    assignments: 0.20,
    trend: 0.15,
  },
  thresholds: {
    lowMax: 35,
    mediumMax: 65,
  },
  limits: {
    attendancePct: 75,
    passMarksPct: 40,
  },
};

export interface RiskInputRecord {
  subjectName?: string | null;
  subjectCode?: string | null;
  period: string;
  attendancePct: number;
  internalMarks: number;
  assignmentsSubmitted: number;
  assignmentsTotal: number;
}

export interface RiskResult {
  score: number;
  level: RiskLevel;
  reasons: string[];
}
