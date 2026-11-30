import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getOrCreateRiskSettings, RISK_SETTING_KEY } from "@/lib/risk/service";
import type { RiskModelSettings } from "@/lib/risk/types";
import { PortalShell } from "@/components/portal-shell";
import { RiskBadge } from "@/components/risk-badge";
import { RecalculateButton } from "@/app/admin/risk/recalculate-button";
import { RiskSettingsPanel } from "@/app/admin/risk/risk-settings-panel";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

async function RiskPageContent() {
  const [user, settings, jobRuns, studentsWithLatest, historyRows] = await Promise.all([
    requireRole("ADMIN"),
    getOrCreateRiskSettings(),
    prisma.jobRun.findMany({
      orderBy: { startedAt: "desc" },
      take: 10,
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
    prisma.settingHistory.findMany({
      where: { key: RISK_SETTING_KEY },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        value: true,
        createdAt: true,
        changedBy: { select: { name: true } },
      },
    }),
  ]);

  const counts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  for (const s of studentsWithLatest) {
    const level = s.riskScores[0]?.level;
    if (level) counts[level]++;
  }

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/risk")}
      title="Risk Engine & Settings"
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">
                Risk Model (v{settings.version})
              </CardTitle>
              <CardDescription>
                Weights and thresholds stored in Setting key &quot;risk.model&quot;.
              </CardDescription>
            </div>
            <RecalculateButton />
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md border border-border p-3 space-y-1 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Weights</p>
              <p>Attendance: {Math.round(settings.weights.attendance * 100)}%</p>
              <p>Internal Marks: {Math.round(settings.weights.marks * 100)}%</p>
              <p>Assignments: {Math.round(settings.weights.assignments * 100)}%</p>
              <p>Trend: {Math.round(settings.weights.trend * 100)}%</p>
            </div>
            <div className="rounded-md border border-border p-3 space-y-1 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Thresholds</p>
              <p>Low: &lt; {settings.thresholds.lowMax}</p>
              <p>
                Medium: {settings.thresholds.lowMax}–{settings.thresholds.mediumMax}
              </p>
              <p>High: &gt; {settings.thresholds.mediumMax}</p>
            </div>
            <div className="rounded-md border border-border p-3 space-y-1 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Limits</p>
              <p>Attendance limit: {settings.limits.attendancePct}%</p>
              <p>Pass mark: {settings.limits.passMarksPct}%</p>
            </div>
          </CardContent>
        </Card>

        <RiskSettingsPanel
          initialSettings={settings}
          history={historyRows.map((h) => ({
            id: h.id,
            createdAt: h.createdAt.toISOString(),
            changedByName: h.changedBy.name,
            settings: h.value as unknown as RiskModelSettings,
          }))}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Low Risk Students</CardDescription>
              <CardTitle className="text-2xl">{counts.LOW}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="LOW" />
            </CardContent>
          </Card>
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Medium Risk Students</CardDescription>
              <CardTitle className="text-2xl">{counts.MEDIUM}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="MEDIUM" />
            </CardContent>
          </Card>
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>High Risk Students</CardDescription>
              <CardTitle className="text-2xl">{counts.HIGH}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="HIGH" />
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Recent Recalculation Runs</CardTitle>
            <CardDescription>Last 10 JobRun executions.</CardDescription>
          </CardHeader>
          <CardContent>
            {jobRuns.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No recalculation runs recorded yet.
              </p>
            ) : (
              <div className="rounded-md border border-border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Job</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Processed</TableHead>
                      <TableHead>Failed</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Note</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobRuns.map((run) => (
                      <TableRow key={run.id}>
                        <TableCell className="font-medium">{run.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{run.status}</Badge>
                        </TableCell>
                        <TableCell>{run.processed}</TableCell>
                        <TableCell>{run.failed}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {run.startedAt.toISOString().slice(0, 16).replace("T", " ")}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {run.error ?? "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminRiskPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING RISK ENGINE SETTINGS..." showSkeletons />
      }
    >
      <RiskPageContent />
    </Suspense>
  );
}
