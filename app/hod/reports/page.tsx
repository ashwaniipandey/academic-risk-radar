import { Suspense } from "react";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodReportData } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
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

async function ReportsContent() {
  const user = await requireRole("HOD");

  let report;
  try {
    report = await getHodReportData(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/reports")}
          title="Department Reports"
        >
          <Card>
            <CardContent className="py-8 text-sm text-red-600 dark:text-red-400">
              {err.message}
            </CardContent>
          </Card>
        </PortalShell>
      );
    }
    throw err;
  }

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/reports")}
      title={`Monthly Report · ${report.department}`}
    >
      <div className="space-y-6">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <CardTitle className="text-base">
                  Monthly Department PDF Report ({report.monthLabel})
                </CardTitle>
                <CardDescription>
                  Contains aggregate counts, top 5 weak subjects, mentor workload, and unattended cases count. No student names are included.
                </CardDescription>
              </div>
              <a
                href="/api/hod/report"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Download report
              </a>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-4 pt-2">
            <div className="rounded border border-border p-3">
              <p className="text-xs text-muted-foreground">Total Students</p>
              <p className="text-xl font-semibold">{report.riskCounts.totalStudents}</p>
            </div>
            <div className="rounded border border-border p-3">
              <p className="text-xs text-muted-foreground">High Risk</p>
              <p className="text-xl font-semibold text-red-700 dark:text-red-400">
                {report.riskCounts.high}
              </p>
              <p className="text-xs text-muted-foreground">
                {report.delta.high >= 0 ? `+${report.delta.high}` : report.delta.high} vs last month
              </p>
            </div>
            <div className="rounded border border-border p-3">
              <p className="text-xs text-muted-foreground">Medium / Low</p>
              <p className="text-xl font-semibold">
                {report.riskCounts.medium} / {report.riskCounts.low}
              </p>
            </div>
            <div className="rounded border border-border p-3">
              <p className="text-xs text-muted-foreground">Unattended (14d)</p>
              <p className="text-xl font-semibold">{report.unattendedCasesCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Top 5 Weak Subjects (Aggregate Only)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {report.topWeakSubjects.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No subject attendance data available.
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
                  {report.topWeakSubjects.map((s) => (
                    <TableRow key={s.subjectCode}>
                      <TableCell className="font-medium">
                        {s.subjectCode} — {s.subjectName}
                      </TableCell>
                      <TableCell className="text-right">
                        {s.belowAttendancePct}% ({s.belowAttendanceCount})
                      </TableCell>
                      <TableCell className="text-right">{s.totalStudents}</TableCell>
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

export default function HodReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading report preview...
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
