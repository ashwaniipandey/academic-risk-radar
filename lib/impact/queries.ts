import { prisma } from "@/lib/prisma";
import { PermissionError, type SessionUser } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import {
  analyzeImpact,
  type ImpactAnalysisResult,
  type StudentPoolInput,
  type TreatedInterventionInput,
} from "@/lib/impact/analysis";

export interface ImpactFilters {
  department?: string;
  dateFrom?: string;
  dateTo?: string;
  type?: string;
  riskBand?: "ALL" | "MEDIUM" | "HIGH";
}

export async function getImpactAnalysisData(
  user: SessionUser,
  filters: ImpactFilters = {}
): Promise<{
  scopeDepartment: string | null;
  departments: string[];
  analysis: ImpactAnalysisResult;
}> {
  if (user.role !== "HOD" && user.role !== "ADMIN") {
    throw new PermissionError("Insufficient permissions", 403);
  }

  let scopeDepartment: string | null = null;
  if (user.role === "HOD") {
    if (!user.department) {
      throw new PermissionError("HOD account has no department assigned", 403);
    }
    if (filters.department && filters.department !== user.department) {
      throw new PermissionError("Access denied to another department", 403);
    }
    scopeDepartment = user.department;
  } else if (filters.department && filters.department !== "ALL") {
    scopeDepartment = filters.department;
  }

  const settings = await getOrCreateRiskSettings();

  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (filters.dateFrom) {
    const d = new Date(filters.dateFrom);
    if (!Number.isNaN(d.getTime())) dateFilter.gte = d;
  }
  if (filters.dateTo) {
    const d = new Date(filters.dateTo);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      dateFilter.lte = d;
    }
  }

  const typeFilter =
    filters.type && filters.type !== "ALL" ? filters.type : undefined;

  // Batch fetch: interventions in scope, student pool with riskScores + intervention dates, and department list
  const [interventionsRaw, studentsRaw, deptRows] = await Promise.all([
    prisma.intervention.findMany({
      where: {
        ...(Object.keys(dateFilter).length > 0 ? { meetingDate: dateFilter } : {}),
        ...(typeFilter ? { type: typeFilter } : {}),
        student: {
          role: "STUDENT",
          ...(scopeDepartment ? { department: scopeDepartment } : {}),
        },
      },
      select: {
        id: true,
        studentId: true,
        mentorId: true,
        type: true,
        outcome: true,
        meetingDate: true,
        baselineRisk: true,
        mentor: { select: { name: true } },
        student: { select: { department: true } },
      },
    }),
    prisma.user.findMany({
      where: {
        role: "STUDENT",
        active: true,
        ...(scopeDepartment ? { department: scopeDepartment } : {}),
      },
      select: {
        id: true,
        department: true,
        riskScores: {
          orderBy: { createdAt: "asc" },
          select: { score: true, createdAt: true },
        },
        studentInterventions: {
          select: { meetingDate: true },
        },
      },
    }),
    user.role === "ADMIN"
      ? prisma.user.findMany({
          where: { role: "STUDENT", department: { not: null } },
          distinct: ["department"],
          select: { department: true },
        })
      : Promise.resolve([]),
  ]);

  // Filter by starting risk band using Setting thresholds
  const filteredInterventions: TreatedInterventionInput[] = interventionsRaw
    .filter((iv) => {
      if (!filters.riskBand || filters.riskBand === "ALL") return true;
      if (filters.riskBand === "HIGH") {
        return iv.baselineRisk > settings.thresholds.mediumMax;
      }
      if (filters.riskBand === "MEDIUM") {
        return (
          iv.baselineRisk >= settings.thresholds.lowMax &&
          iv.baselineRisk <= settings.thresholds.mediumMax
        );
      }
      return true;
    })
    .map((iv) => ({
      id: iv.id,
      studentId: iv.studentId,
      mentorId: iv.mentorId,
      mentorName: iv.mentor.name,
      department: iv.student.department,
      type: iv.type,
      outcome: iv.outcome,
      meetingDate: iv.meetingDate,
      baselineRisk: iv.baselineRisk,
    }));

  const studentPool: StudentPoolInput[] = studentsRaw.map((s) => ({
    id: s.id,
    department: s.department,
    riskScores: s.riskScores.map((r) => ({
      score: r.score,
      createdAt: r.createdAt,
    })),
    interventionDates: s.studentInterventions.map((iv) => iv.meetingDate),
  }));

  const analysis = analyzeImpact(filteredInterventions, studentPool);

  await logAudit({
    actorId: user.id,
    action: "IMPACT_ANALYSIS_VIEWED",
    entity: "Department",
    entityId: scopeDepartment ?? "ALL",
    metadata: {
      role: user.role,
      filters: {
        department: filters.department ?? null,
        dateFrom: filters.dateFrom ?? null,
        dateTo: filters.dateTo ?? null,
        type: filters.type ?? null,
        riskBand: filters.riskBand ?? null,
      },
      totalInterventions: analysis.totalInterventions,
    },
  });

  const departments = deptRows
    .map((d) => d.department)
    .filter((d): d is string => Boolean(d))
    .sort();

  return {
    scopeDepartment,
    departments,
    analysis,
  };
}
