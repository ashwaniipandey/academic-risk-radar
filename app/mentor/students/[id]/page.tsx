import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import {
  getMentorUnreadAlerts,
  getStudent360Data,
} from "@/lib/mentor/queries";
import { PortalShell } from "@/components/portal-shell";
import { RiskBadge } from "@/components/risk-badge";
import { RiskTrendChart } from "@/app/mentor/students/[id]/risk-trend-chart";
import { InterventionsPanel } from "@/app/mentor/students/[id]/interventions-panel";
import { buttonVariants } from "@/components/ui/button";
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

function heatmapCellClass(attendancePct: number, internalMarks: number): string {
  if (attendancePct < 60 || internalMarks < 40) {
    return "bg-red-50 text-red-900 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800";
  }
  if (attendancePct < 75 || internalMarks < 60) {
    return "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800";
  }
  return "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800";
}

async function Student360Content({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("MENTOR")]);

  let student;
  try {
    student = await getStudent360Data(user, id);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  if (!student) notFound();

  const alerts = await getMentorUnreadAlerts(user.id);

  const latestRisk =
    student.riskScores.length > 0
      ? student.riskScores[student.riskScores.length - 1]
      : null;

  const latestReasons = Array.isArray(latestRisk?.reasons)
    ? (latestRisk.reasons as string[])
    : [];

  const trendData = student.riskScores.map((rs) => ({
    date: rs.createdAt.toISOString().slice(0, 10),
    score: rs.score,
  }));

  const periods = [
    ...new Set(student.academicRecords.map((r) => r.period)),
  ].sort();

  const subjectsMap = new Map<
    string,
    {
      code: string;
      name: string;
      byPeriod: Map<
        string,
        {
          attendancePct: number;
          internalMarks: number;
          assignmentsSubmitted: number;
          assignmentsTotal: number;
        }
      >;
    }
  >();

  for (const r of student.academicRecords) {
    if (!subjectsMap.has(r.subject.id)) {
      subjectsMap.set(r.subject.id, {
        code: r.subject.code,
        name: r.subject.name,
        byPeriod: new Map(),
      });
    }
    subjectsMap.get(r.subject.id)!.byPeriod.set(r.period, {
      attendancePct: r.attendancePct,
      internalMarks: r.internalMarks,
      assignmentsSubmitted: r.assignmentsSubmitted,
      assignmentsTotal: r.assignmentsTotal,
    });
  }

  const subjects = [...subjectsMap.values()];
  const latestPeriod = periods[periods.length - 1];

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor/students")}
      title="Student 360"
      alerts={alerts}
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-lg">{student.name}</CardTitle>
              <CardDescription>
                {student.email} · {student.department ?? "No department"} ·
                Semester: {student.enrollments[0]?.semester ?? "—"} · Source:{" "}
                {student.source}
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              {latestRisk ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold">
                    {latestRisk.score}
                  </span>
                  <RiskBadge level={latestRisk.level} />
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Unscored</span>
              )}
              <Link
                href="/mentor/students"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Back to Queue
              </Link>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="shadow-none lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Risk Score Trend</CardTitle>
              <CardDescription>
                Historical risk score over recalculation runs.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RiskTrendChart data={trendData} />
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Latest Risk Reasons</CardTitle>
              <CardDescription>
                Rule-based factors ordered by impact.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {latestReasons.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No risk reasons recorded yet.
                </p>
              ) : (
                <ul className="list-disc pl-4 space-y-2 text-sm">
                  {latestReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">
              Subject &times; Period Heatmap
            </CardTitle>
            <CardDescription>
              Attendance % and internal marks per period (green = on track,
              amber = watch, red = critical).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {subjects.length === 0 || periods.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No academic records imported for this student.
              </p>
            ) : (
              <div className="rounded-md border border-border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Subject</TableHead>
                      {periods.map((p) => (
                        <TableHead key={p} className="text-center">
                          {p}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((sub) => (
                      <TableRow key={sub.code}>
                        <TableCell className="font-medium">
                          {sub.code} · {sub.name}
                        </TableCell>
                        {periods.map((p) => {
                          const cell = sub.byPeriod.get(p);
                          if (!cell) {
                            return (
                              <TableCell
                                key={p}
                                className="text-center text-xs text-muted-foreground"
                              >
                                —
                              </TableCell>
                            );
                          }
                          return (
                            <TableCell key={p} className="p-1.5">
                              <div
                                className={`rounded border px-2 py-1 text-center text-xs font-mono ${heatmapCellClass(
                                  cell.attendancePct,
                                  cell.internalMarks
                                )}`}
                              >
                                {Math.round(cell.attendancePct)}% /{" "}
                                {Math.round(cell.internalMarks)}
                              </div>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">
              Latest Subject Breakdown {latestPeriod ? `(${latestPeriod})` : ""}
            </CardTitle>
            <CardDescription>
              Attendance, internal marks, and assignment completion.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!latestPeriod || subjects.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No subject records available.
              </p>
            ) : (
              <div className="rounded-md border border-border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Subject</TableHead>
                      <TableHead>Attendance %</TableHead>
                      <TableHead>Internal Marks</TableHead>
                      <TableHead>Assignments</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subjects.map((sub) => {
                      const rec = sub.byPeriod.get(latestPeriod);
                      return (
                        <TableRow key={sub.code}>
                          <TableCell className="font-medium">
                            {sub.code} · {sub.name}
                          </TableCell>
                          <TableCell>
                            {rec ? `${rec.attendancePct}%` : "—"}
                          </TableCell>
                          <TableCell>
                            {rec ? `${rec.internalMarks}%` : "—"}
                          </TableCell>
                          <TableCell>
                            {rec
                              ? `${rec.assignmentsSubmitted} / ${rec.assignmentsTotal}`
                              : "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <InterventionsPanel
          studentId={student.id}
          interventions={student.studentInterventions.map((iv) => ({
            id: iv.id,
            type: iv.type,
            meetingDate: iv.meetingDate.toISOString(),
            notes: iv.notes,
            sharedNotes: iv.sharedNotes,
            status: iv.status,
            outcome: iv.outcome,
            followUpDate: iv.followUpDate ? iv.followUpDate.toISOString() : null,
            baselineRisk: iv.baselineRisk,
            actionItems: iv.actionItems.map((a) => ({
              id: a.id,
              title: a.title,
              dueDate: a.dueDate.toISOString(),
              done: a.done,
            })),
            escalations: iv.escalations.map((e) => ({
              id: e.id,
              toRole: e.toRole,
              status: e.status,
              createdAt: e.createdAt.toISOString(),
            })),
          }))}
        />
      </div>
    </PortalShell>
  );
}

export default function Student360Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading student profile...
        </div>
      }
    >
      <Student360Content params={params} />
    </Suspense>
  );
}
