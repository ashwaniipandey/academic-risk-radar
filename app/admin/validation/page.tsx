import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import {
  computeValidationMetrics,
  MIN_VALIDATION_OUTCOMES,
  periodStartDate,
  type ValidationPair,
} from "@/lib/admin/validation";
import { PortalShell } from "@/components/portal-shell";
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

async function ValidationContent() {
  const user = await requireRole("ADMIN");

  const outcomes = await prisma.studentOutcome.findMany({
    select: {
      studentId: true,
      period: true,
      result: true,
      source: true,
    },
  });

  const studentIds = [...new Set(outcomes.map((o) => o.studentId))];
  const riskScores = studentIds.length
    ? await prisma.riskScore.findMany({
        where: { studentId: { in: studentIds } },
        orderBy: { createdAt: "desc" },
        select: { studentId: true, level: true, createdAt: true },
      })
    : [];

  const scoresByStudent = new Map<
    string,
    Array<{ level: "LOW" | "MEDIUM" | "HIGH"; createdAt: Date }>
  >();
  for (const rs of riskScores) {
    const arr = scoresByStudent.get(rs.studentId) ?? [];
    arr.push(rs);
    scoresByStudent.set(rs.studentId, arr);
  }

  const pairs: ValidationPair[] = [];
  const sourcesUsed = new Set<string>();

  for (const o of outcomes) {
    sourcesUsed.add(o.source);
    const cutoff = periodStartDate(o.period);
    const studentScores = scoresByStudent.get(o.studentId) ?? [];
    const latestBefore = cutoff
      ? studentScores.find((rs) => rs.createdAt.getTime() < cutoff.getTime())
      : studentScores[0];

    if (latestBefore) {
      pairs.push({
        studentId: o.studentId,
        predictedLevel: latestBefore.level,
        actualResult: o.result,
      });
    }
  }

  const metrics = computeValidationMetrics(pairs);

  await logAudit({
    actorId: user.id,
    action: "MODEL_VALIDATION_VIEWED",
    entity: "StudentOutcome",
    entityId: "validation",
    metadata: {
      totalOutcomes: metrics.totalOutcomes,
      insufficient: metrics.insufficient,
    },
  });

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/validation")}
      title="Risk Model Validation"
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">
              Predicted Risk vs Actual Outcomes
            </CardTitle>
            <CardDescription>
              Compares each student&apos;s latest RiskScore before the outcome period with their recorded outcome (HIGH = predicted at risk; FAIL or DROPOUT = actual at risk).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3 text-xs">
            <Badge variant="outline">
              Matched outcomes: {metrics.totalOutcomes}
            </Badge>
            <Badge variant="outline">
              Students: {metrics.uniqueStudents}
            </Badge>
            <Badge variant="outline">
              Sources:{" "}
              {sourcesUsed.size > 0 ? [...sourcesUsed].join(", ") : "None"}
            </Badge>
          </CardContent>
        </Card>

        {metrics.insufficient ? (
          <Card className="shadow-none">
            <CardContent className="py-10 text-center space-y-2">
              <p className="text-sm font-medium">Not enough data yet</p>
              <p className="text-xs text-muted-foreground">
                Model validation requires at least {MIN_VALIDATION_OUTCOMES} matched student outcomes (currently {metrics.totalOutcomes}). Import outcomes via Data Import (type: OUTCOMES).
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="shadow-none">
                <CardHeader className="pb-2">
                  <CardDescription>Precision</CardDescription>
                  <CardTitle className="text-2xl">
                    {(metrics.precision! * 100).toFixed(1)}%
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Share of HIGH-risk predictions that resulted in FAIL/DROPOUT
                </CardContent>
              </Card>

              <Card className="shadow-none">
                <CardHeader className="pb-2">
                  <CardDescription>Recall</CardDescription>
                  <CardTitle className="text-2xl">
                    {(metrics.recall! * 100).toFixed(1)}%
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Share of FAIL/DROPOUT students flagged as HIGH risk beforehand
                </CardContent>
              </Card>

              <Card className="shadow-none">
                <CardHeader className="pb-2">
                  <CardDescription>False-Alarm Rate</CardDescription>
                  <CardTitle className="text-2xl">
                    {(metrics.falseAlarmRate! * 100).toFixed(1)}%
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Share of PASS students flagged as HIGH risk
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Confusion Matrix</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead></TableHead>
                      <TableHead className="text-right">
                        Actual At Risk (FAIL/DROPOUT)
                      </TableHead>
                      <TableHead className="text-right">
                        Actual Not At Risk (PASS)
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="font-medium">
                        Predicted At Risk (HIGH)
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        TP: {metrics.tp}
                      </TableCell>
                      <TableCell className="text-right">
                        FP: {metrics.fp}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="font-medium">
                        Predicted Low/Medium
                      </TableCell>
                      <TableCell className="text-right">
                        FN: {metrics.fn}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        TN: {metrics.tn}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </PortalShell>
  );
}

export default function AdminValidationPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="COMPUTING MODEL VALIDATION..." showSkeletons />
      }
    >
      <ValidationContent />
    </Suspense>
  );
}
