import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function AdminContent() {
  const user = await requireRole("ADMIN");
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    roleCountsRaw,
    studentsWithRisk,
    lastRiskJob,
    pendingEscalations,
    failedImports7d,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role"],
      where: { active: true },
      _count: { _all: true },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT", active: true },
      select: {
        riskScores: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { level: true },
        },
      },
    }),
    prisma.jobRun.findFirst({
      where: { name: "risk-recalculation" },
      orderBy: { startedAt: "desc" },
    }),
    prisma.escalation.count({
      where: { status: "PENDING" },
    }),
    prisma.importJob.count({
      where: {
        createdAt: { gte: sevenDaysAgo },
        OR: [{ status: "FAILED" }, { errorCount: { gt: 0 } }],
      },
    }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "ADMIN_OVERVIEW_VIEWED",
    entity: "System",
    entityId: "admin-overview",
    metadata: {},
  });

  const roleCounts: Record<string, number> = {
    STUDENT: 0,
    MENTOR: 0,
    HOD: 0,
    ADMIN: 0,
  };
  for (const r of roleCountsRaw) {
    roleCounts[r.role] = r._count._all;
  }

  const riskCounts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const s of studentsWithRisk) {
    const lvl = s.riskScores[0]?.level;
    if (lvl) riskCounts[lvl] += 1;
  }

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin")}
      title="Admin Overview"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Users by role */}
          <Link href="/admin/users" className="block group">
            <Card className="card-raised card-hover h-full">
              <CardHeader className="pb-2">
                <CardDescription>Active Users by Role</CardDescription>
                <CardTitle className="text-2xl">
                  {roleCounts.STUDENT +
                    roleCounts.MENTOR +
                    roleCounts.HOD +
                    roleCounts.ADMIN}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1">
                <p>
                  Students: {roleCounts.STUDENT} · Mentors: {roleCounts.MENTOR}
                </p>
                <p>
                  HODs: {roleCounts.HOD} · Admins: {roleCounts.ADMIN}
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Students by risk level */}
          <Link href="/admin/risk" className="block group">
            <Card className="card-raised card-hover h-full">
              <CardHeader className="pb-2">
                <CardDescription>Students by Risk Level</CardDescription>
                <CardTitle className="text-2xl">
                  {riskCounts.HIGH + riskCounts.MEDIUM + riskCounts.LOW}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1">
                <p className="text-rose-400 font-medium">
                  High: {riskCounts.HIGH}
                </p>
                <p className="text-muted-foreground">
                  Medium: {riskCounts.MEDIUM} · Low: {riskCounts.LOW}
                </p>
              </CardContent>
            </Card>
          </Link>

          {/* Last risk job */}
          <Link href="/admin/jobs" className="block group">
            <Card className="card-raised card-hover h-full">
              <CardHeader className="pb-2">
                <CardDescription>Last Risk Job Status</CardDescription>
                <CardTitle className="text-xl flex items-center gap-2">
                  {lastRiskJob ? (
                    <Badge variant="outline">{lastRiskJob.status}</Badge>
                  ) : (
                    <span className="text-muted-foreground text-base">
                      Never run
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {lastRiskJob
                  ? `${lastRiskJob.processed} processed · ${lastRiskJob.startedAt
                      .toISOString()
                      .slice(0, 16)
                      .replace("T", " ")}`
                  : "Click to open job monitor"}
              </CardContent>
            </Card>
          </Link>

          {/* Pending escalations */}
          <Link href="/admin/impact" className="block group">
            <Card className="card-raised card-hover h-full">
              <CardHeader className="pb-2">
                <CardDescription>Pending Escalations</CardDescription>
                <CardTitle className="text-2xl">{pendingEscalations}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Across all departments · View impact →
              </CardContent>
            </Card>
          </Link>

          {/* Failed imports in last 7 days */}
          <Link href="/admin/import" className="block group">
            <Card className="card-raised card-hover h-full">
              <CardHeader className="pb-2">
                <CardDescription>Failed / Partial Imports (7d)</CardDescription>
                <CardTitle className="text-2xl">{failedImports7d}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                Jobs with errors in the last 7 days
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </PortalShell>
  );
}

export default function AdminHomePage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING ADMIN CONSOLE..." showSkeletons />
      }
    >
      <AdminContent />
    </Suspense>
  );
}
