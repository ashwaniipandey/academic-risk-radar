import { Suspense } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodOverviewData } from "@/lib/hod/queries";
import { prisma } from "@/lib/prisma";
import { PortalShell } from "@/components/portal-shell";
import {
  MonthlyHighTrendChart,
  RiskDistributionChart,
} from "@/app/hod/hod-charts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function DeltaIndicator({
  delta,
  inverseGood = true,
}: {
  delta: number;
  inverseGood?: boolean;
}) {
  if (delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
        No change vs last month
      </span>
    );
  }
  const isUp = delta > 0;
  const Icon = isUp ? ArrowUp : ArrowDown;
  const good = inverseGood ? !isUp : isUp;
  const color = good
    ? "text-emerald-400"
    : "text-rose-400";

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {isUp ? `+${delta}` : delta} vs last month
    </span>
  );
}

async function HodOverviewContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodOverviewData(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod")}
          title="HOD Portal"
        >
          <Card>
            <CardContent className="py-8 text-sm text-rose-400">
              {err.message}
            </CardContent>
          </Card>
        </PortalShell>
      );
    }
    throw err;
  }

  const { current, delta } = data.monthOverMonth;

  const [pendingMeetingRequests, activeDisciplineCount] = await Promise.all([
    prisma.meetingRequest.findMany({
      where: {
        targetUserId: user.id,
        targetRole: "HOD",
        status: "PENDING",
        student: { department: data.department },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        topic: true,
        student: { select: { id: true, name: true } },
      },
    }),
    prisma.disciplineRecord.count({
      where: {
        status: { in: ["ACTIVE", "UNDER_REVIEW"] },
        student: { role: "STUDENT", active: true, department: data.department },
      },
    }),
  ]);

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod")}
      title={`Department Overview · ${data.department}`}
    >
      <div className="space-y-6">
        {/* Stat cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Total Students</CardDescription>
              <CardTitle className="text-2xl">{current.totalStudents}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Active in {data.department}
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>High Risk</CardDescription>
              <CardTitle className="text-2xl text-rose-400">
                {current.high}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DeltaIndicator delta={delta.high} inverseGood />
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Medium Risk</CardDescription>
              <CardTitle className="text-2xl text-amber-300">
                {current.medium}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DeltaIndicator delta={delta.medium} inverseGood />
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Low Risk</CardDescription>
              <CardTitle className="text-2xl text-emerald-400">
                {current.low}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DeltaIndicator delta={delta.low} inverseGood={false} />
            </CardContent>
          </Card>

          <Link
            href="/hod/discipline"
            className="block rounded-xl focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/50"
          >
            <Card className="card-raised h-full border-white/10 transition-colors hover:border-[#ECF59B]/50">
              <CardHeader className="pb-2">
                <CardDescription>Active UMC / Discipline</CardDescription>
                <CardTitle className="text-2xl text-[#ECF59B]">
                  {activeDisciplineCount}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-white/60">
                Review department cases &rarr;
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Risk Distribution</CardTitle>
              <CardDescription>Current active students by risk level</CardDescription>
            </CardHeader>
            <CardContent>
              <RiskDistributionChart
                high={current.high}
                medium={current.medium}
                low={current.low}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">High-Risk Trend (6 Months)</CardTitle>
              <CardDescription>
                Monthly count of High-risk students in {data.department}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MonthlyHighTrendChart data={data.monthlyHighTrend} />
            </CardContent>
          </Card>
        </div>

        {/* Quick navigation */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/hod/heatmap"
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/40 transition-colors"
          >
            <p className="text-sm font-semibold">Attendance Heatmap</p>
            <p className="text-xs text-muted-foreground mt-1">
              Semester × subject attendance breakdown
            </p>
          </Link>
          <Link
            href="/hod/mentors"
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/40 transition-colors"
          >
            <p className="text-sm font-semibold">Mentor Workload</p>
            <p className="text-xs text-muted-foreground mt-1">
              Caseloads and 14-day coverage
            </p>
          </Link>
          <Link
            href="/hod/unattended"
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/40 transition-colors"
          >
            <p className="text-sm font-semibold">Unattended Cases</p>
            <p className="text-xs text-muted-foreground mt-1">
              High-risk students without recent action
            </p>
          </Link>
          <Link
            href="/hod/escalations"
            className="rounded-lg border border-border bg-card p-4 hover:bg-muted/40 transition-colors"
          >
            <p className="text-sm font-semibold">Escalations Inbox</p>
            <p className="text-xs text-muted-foreground mt-1">
              Review and respond to mentor escalations
            </p>
          </Link>
        </div>

        {/* Pending Meeting Requests */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base text-white">
                Pending Meeting Requests
              </CardTitle>
              <CardDescription className="text-white/55">
                Students in {data.department} requesting a meeting with you.
              </CardDescription>
            </div>
            <Link
              href="/hod/meetings"
              className="rounded-lg border border-[#ECF59B]/40 bg-[#ECF59B]/10 px-3 py-1.5 text-xs font-semibold text-[#ECF59B] hover:bg-[#ECF59B]/20 transition-colors"
            >
              Open Inbox ({pendingMeetingRequests.length})
            </Link>
          </CardHeader>
          <CardContent>
            {pendingMeetingRequests.length === 0 ? (
              <p className="py-5 text-center text-sm text-white/50">
                No pending student meeting requests for {data.department}.
              </p>
            ) : (
              <ul className="divide-y divide-white/10">
                {pendingMeetingRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div>
                      <Link
                        href={`/hod/students/${req.student.id}`}
                        className="font-medium text-white hover:text-[#ECF59B]"
                      >
                        {req.student.name}
                      </Link>
                      <p className="text-xs text-white/55">{req.topic}</p>
                    </div>
                    <Link
                      href="/hod/meetings"
                      className="text-xs font-medium text-[#ECF59B] hover:underline"
                    >
                      Schedule &rarr;
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function HodHomePage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING DEPARTMENT OVERVIEW..." showSkeletons />
      }
    >
      <HodOverviewContent />
    </Suspense>
  );
}
