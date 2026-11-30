import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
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

const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "CRON_SECRET",
] as const;

async function HealthContent() {
  const user = await requireRole("ADMIN");
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [failedJobs7d, failedEmails7d, failedImports7d, lastRiskCron, lastDigestCron] =
    await Promise.all([
      prisma.jobRun.count({
        where: { status: "FAILED", startedAt: { gte: sevenDaysAgo } },
      }),
      prisma.emailLog.count({
        where: { status: "FAILED", createdAt: { gte: sevenDaysAgo } },
      }),
      prisma.importJob.count({
        where: {
          createdAt: { gte: sevenDaysAgo },
          OR: [{ status: "FAILED" }, { errorCount: { gt: 0 } }],
        },
      }),
      prisma.jobRun.findFirst({
        where: { name: "risk-recalculation" },
        orderBy: { startedAt: "desc" },
        select: { status: true, startedAt: true, finishedAt: true },
      }),
      prisma.jobRun.findFirst({
        where: { name: "weekly-digest" },
        orderBy: { startedAt: "desc" },
        select: { status: true, startedAt: true, finishedAt: true },
      }),
    ]);

  await logAudit({
    actorId: user.id,
    action: "HEALTH_VIEWED",
    entity: "System",
    entityId: "health",
    metadata: {},
  });

  const envChecks = REQUIRED_ENV_VARS.map((key) => ({
    key,
    isSet: Boolean(process.env[key] && process.env[key]!.trim().length > 0),
  }));

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/health")}
      title="System Health"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Failed Jobs (7d)</CardDescription>
              <CardTitle className="text-2xl">{failedJobs7d}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Failed Emails (7d)</CardDescription>
              <CardTitle className="text-2xl">{failedEmails7d}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Failed / Partial Imports (7d)</CardDescription>
              <CardTitle className="text-2xl">{failedImports7d}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card className="shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Last Cron Run Times</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span>Nightly Risk Recalculation (`/api/cron/risk`)</span>
              <span className="text-muted-foreground">
                {lastRiskCron
                  ? `${lastRiskCron.status} · ${lastRiskCron.startedAt
                      .toISOString()
                      .slice(0, 19)
                      .replace("T", " ")}`
                  : "Never run"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span>Weekly Mentor Digest (`/api/cron/digest`)</span>
              <span className="text-muted-foreground">
                {lastDigestCron
                  ? `${lastDigestCron.status} · ${lastDigestCron.startedAt
                      .toISOString()
                      .slice(0, 19)
                      .replace("T", " ")}`
                  : "Never run"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Environment Checks</CardTitle>
            <CardDescription>
              Indicates whether required environment variables are configured (values are never shown).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {envChecks.map((env) => (
              <div
                key={env.key}
                className="flex items-center justify-between text-sm border-b last:border-b-0 border-border py-1.5"
              >
                <span className="font-mono text-xs">{env.key}</span>
                <Badge
                  variant="outline"
                  className={
                    env.isSet
                      ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                      : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                  }
                >
                  {env.isSet ? "Set" : "Missing"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminHealthPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="INSPECTING SYSTEM HEALTH..." showSkeletons />
      }
    >
      <HealthContent />
    </Suspense>
  );
}
