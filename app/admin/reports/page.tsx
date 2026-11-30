import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getInstitutionReportData } from "@/lib/admin/reports";
import { PortalShell } from "@/components/portal-shell";
import { Button, buttonVariants } from "@/components/ui/button";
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

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ department?: string; month?: string }>;
}) {
  const [rawParams, user] = await Promise.all([
    searchParams,
    requireRole("ADMIN"),
  ]);

  const data = await getInstitutionReportData({
    department: rawParams.department,
    month: rawParams.month,
  });

  await logAudit({
    actorId: user.id,
    action: "INSTITUTION_REPORT_VIEWED",
    entity: "Report",
    entityId: `${data.department}-${data.monthLabel}`,
    metadata: { department: data.department, month: data.monthLabel },
  });

  const exportBase = `/api/admin/reports?department=${encodeURIComponent(
    data.department
  )}&month=${encodeURIComponent(data.monthLabel)}`;

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/reports")}
      title="Institution Reports"
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">
                Institution-Level Aggregate Report
              </CardTitle>
              <CardDescription>
                Aggregate counts only — no student names are included in PDF or Excel exports.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <a
                href={`${exportBase}&format=pdf`}
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Download PDF
              </a>
              <a
                href={`${exportBase}&format=xlsx`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Download Excel
              </a>
            </div>
          </CardHeader>
          <CardContent>
            <form
              method="GET"
              action="/admin/reports"
              className="flex flex-wrap items-end gap-3"
            >
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Department</span>
                <select
                  name="department"
                  defaultValue={data.department}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="ALL">All Departments</option>
                  {data.departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Month</span>
                <input
                  type="month"
                  name="month"
                  defaultValue={data.monthLabel}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <Button type="submit" size="sm">
                Apply
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Total Students</CardDescription>
              <CardTitle className="text-2xl">
                {data.riskCounts.totalStudents}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Completeness: {data.dataCompletenessPct}%
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>High Risk</CardDescription>
              <CardTitle className="text-2xl text-rose-400">
                {data.riskCounts.high}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {data.delta.high >= 0 ? `+${data.delta.high}` : data.delta.high} vs
              last month
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Interventions (Status)</CardDescription>
              <CardTitle className="text-lg">
                {data.interventionsByStatus.OPEN} /{" "}
                {data.interventionsByStatus.IN_PROGRESS} /{" "}
                {data.interventionsByStatus.RESOLVED}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Open / In Progress / Resolved
            </CardContent>
          </Card>

          <Card className="shadow-none">
            <CardHeader className="pb-2">
              <CardDescription>Outcomes</CardDescription>
              <CardTitle className="text-lg">
                {data.interventionsByOutcome.IMPROVED} /{" "}
                {data.interventionsByOutcome.NO_CHANGE} /{" "}
                {data.interventionsByOutcome.ESCALATED}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Improved / No Change / Escalated
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top 5 Weak Subjects</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {data.topWeakSubjects.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No subject records found for this scope.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Below Threshold</TableHead>
                    <TableHead className="text-right">Total Students</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.topWeakSubjects.map((s) => (
                    <TableRow key={s.subjectCode}>
                      <TableCell className="font-medium">
                        {s.subjectCode} — {s.subjectName}
                      </TableCell>
                      <TableCell className="text-right">
                        {s.belowPct}% ({s.belowCount})
                      </TableCell>
                      <TableCell className="text-right">
                        {s.totalStudents}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string; month?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING INSTITUTION REPORTS..." showSkeletons />
      }
    >
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
