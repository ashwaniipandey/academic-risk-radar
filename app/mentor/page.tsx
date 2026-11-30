import { Suspense } from "react";
import Link from "next/link";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import { getMentorTodayData } from "@/lib/mentor/queries";
import { prisma } from "@/lib/prisma";
import { PortalShell } from "@/components/portal-shell";
import { RiskBadge } from "@/components/risk-badge";
import { MarkAlertReadButton } from "@/app/mentor/mark-alert-read-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function MentorTodayContent() {
  const user = await requireRole("MENTOR");
  const [data, pendingRequests] = await Promise.all([
    getMentorTodayData(user.id),
    prisma.meetingRequest.findMany({
      where: { targetUserId: user.id, targetRole: "MENTOR", status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        topic: true,
        createdAt: true,
        student: { select: { id: true, name: true } },
      },
    }),
  ]);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor")}
      title="Mentor Today"
      alerts={data.unreadAlerts}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>My Students</CardDescription>
              <CardTitle className="text-2xl">{data.totalStudents}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>High Risk</CardDescription>
              <CardTitle className="text-2xl">{data.highCount}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="HIGH" />
            </CardContent>
          </Card>
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Medium Risk</CardDescription>
              <CardTitle className="text-2xl">{data.mediumCount}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="MEDIUM" />
            </CardContent>
          </Card>
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Low Risk</CardDescription>
              <CardTitle className="text-2xl">{data.lowCount}</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskBadge level="LOW" />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-none">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">Needs Attention</CardTitle>
                <CardDescription>
                  High-risk students with no intervention in the last 7 days.
                </CardDescription>
              </div>
              <Link
                href="/mentor/students?riskLevel=HIGH"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                View Queue
              </Link>
            </CardHeader>
            <CardContent>
              {data.needsAttention.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No high-risk students awaiting contact.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.needsAttention.map((s) => (
                    <li
                      key={s.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <Link
                          href={`/mentor/students/${s.id}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {s.name}
                        </Link>
                        <p className="text-xs text-muted-foreground truncate">
                          {s.topReason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-muted-foreground">
                          {s.score}
                        </span>
                        <RiskBadge level="HIGH" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Unread Alerts</CardTitle>
              <CardDescription>
                Students who recently moved to High Risk.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.unreadAlerts.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  All alerts have been reviewed.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.unreadAlerts.map((a) => (
                    <li
                      key={a.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <Link
                          href={`/mentor/students/${a.studentId}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {a.studentName}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {a.message}
                        </p>
                      </div>
                      <MarkAlertReadButton alertId={a.id} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Overdue Follow-ups</CardTitle>
              <CardDescription>
                Open interventions whose follow-up date has passed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.overdueFollowUps.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No overdue follow-ups.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.overdueFollowUps.map((f) => (
                    <li
                      key={f.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <Link
                          href={`/mentor/students/${f.student.id}`}
                          className="font-medium hover:underline"
                        >
                          {f.student.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {f.type.replace(/_/g, " ")}
                        </p>
                      </div>
                      <span className="text-xs font-mono text-destructive">
                        Due {f.followUpDate?.toISOString().slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Meetings Today</CardTitle>
              <CardDescription>
                Interventions scheduled for today.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.meetingsToday.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No meetings scheduled for today.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.meetingsToday.map((m) => (
                    <li
                      key={m.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <Link
                          href={`/mentor/students/${m.student.id}`}
                          className="font-medium hover:underline"
                        >
                          {m.student.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {m.type.replace(/_/g, " ")}
                        </p>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">
                        {m.meetingDate.toISOString().slice(11, 16)} · {m.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-white/10 bg-[#111116] shadow-none">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base text-white">
                Pending Meeting Requests
              </CardTitle>
              <CardDescription className="text-white/55">
                Student meeting requests awaiting your schedule confirmation.
              </CardDescription>
            </div>
            <Link
              href="/mentor/meetings"
              className="rounded-lg border border-[#ECF59B]/40 bg-[#ECF59B]/10 px-3 py-1.5 text-xs font-semibold text-[#ECF59B] hover:bg-[#ECF59B]/20 transition-colors"
            >
              Open Inbox ({pendingRequests.length})
            </Link>
          </CardHeader>
          <CardContent>
            {pendingRequests.length === 0 ? (
              <p className="py-5 text-center text-sm text-white/50">
                No pending meeting requests right now.
              </p>
            ) : (
              <ul className="divide-y divide-white/10">
                {pendingRequests.map((req) => (
                  <li
                    key={req.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div>
                      <Link
                        href={`/mentor/students/${req.student.id}`}
                        className="font-medium text-white hover:text-[#ECF59B]"
                      >
                        {req.student.name}
                      </Link>
                      <p className="text-xs text-white/55">{req.topic}</p>
                    </div>
                    <Link
                      href="/mentor/meetings"
                      className="text-xs font-medium text-[#ECF59B] hover:underline"
                    >
                      Review &rarr;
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

export default function MentorHomePage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING MENTOR DASHBOARD..." showSkeletons />
      }
    >
      <MentorTodayContent />
    </Suspense>
  );
}
