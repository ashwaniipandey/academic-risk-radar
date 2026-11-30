import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodStudentDetail } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { RiskBadge } from "@/components/risk-badge";
import { RiskTrendChart } from "@/app/mentor/students/[id]/risk-trend-chart";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function HodStudentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("HOD")]);

  let student;
  try {
    student = await getHodStudentDetail(user, id);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  if (!student) notFound();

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

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/unattended")}
      title={`Student Summary · ${student.name}`}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">{student.name}</h2>
            <p className="text-sm text-muted-foreground">
              {student.email} · {student.department ?? "No department"} · Mentor:{" "}
              {student.mentor ? student.mentor.name : "Unassigned"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {latestRisk && (
              <>
                <RiskBadge level={latestRisk.level} />
                <span className="text-sm font-medium">
                  Score: {Math.round(latestRisk.score)}/100
                </span>
              </>
            )}
            <Link
              href="/hod/unattended"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Back
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Risk Score Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <RiskTrendChart data={trendData} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Latest Risk Reasons</CardTitle>
              <CardDescription>Factors contributing to current score</CardDescription>
            </CardHeader>
            <CardContent>
              {latestReasons.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No risk reasons recorded yet.
                </p>
              ) : (
                <ul className="list-disc pl-5 space-y-2 text-sm">
                  {latestReasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Interventions Timeline (Read-Only)
            </CardTitle>
            <CardDescription>
              Includes both shared notes and private mentor notes visible to HOD.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {student.studentInterventions.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No interventions recorded for this student yet.
              </p>
            ) : (
              <ul className="space-y-4">
                {student.studentInterventions.map((iv) => (
                  <li key={iv.id} className="rounded-md border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-sm font-semibold">
                          {iv.type.replace(/_/g, " ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Mentor: {iv.mentor.name} · Meeting:{" "}
                          {iv.meetingDate.toLocaleDateString()} · Baseline risk:{" "}
                          {Math.round(iv.baselineRisk)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{iv.status}</Badge>
                        {iv.outcome && (
                          <Badge variant="outline">{iv.outcome}</Badge>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      <p>
                        <span className="font-medium text-xs uppercase text-muted-foreground">
                          Private Notes:{" "}
                        </span>
                        {iv.notes}
                      </p>
                      {iv.sharedNotes && (
                        <p>
                          <span className="font-medium text-xs uppercase text-muted-foreground">
                            Shared Notes:{" "}
                          </span>
                          {iv.sharedNotes}
                        </p>
                      )}
                    </div>

                    {iv.actionItems.length > 0 && (
                      <div className="pt-1">
                        <p className="text-xs font-medium text-muted-foreground mb-1">
                          Action Items (
                          {iv.actionItems.filter((a) => a.done).length}/
                          {iv.actionItems.length} done):
                        </p>
                        <ul className="space-y-1 text-xs">
                          {iv.actionItems.map((ai) => (
                            <li
                              key={ai.id}
                              className={
                                ai.done
                                  ? "line-through text-muted-foreground"
                                  : "text-foreground"
                              }
                            >
                              • {ai.title} (due {ai.dueDate.toLocaleDateString()})
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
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

export default function HodStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading student summary...
        </div>
      }
    >
      <HodStudentDetailContent params={params} />
    </Suspense>
  );
}
