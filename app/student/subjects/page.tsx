import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentSubjectRecords } from "@/lib/student/queries";
import { PortalShell } from "@/components/portal-shell";
import { AttendanceCalculator } from "@/app/student/subjects/attendance-calculator";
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

function isWeak(a: number, m: number) {
  return a < 75 || m < 40;
}

async function SubjectsContent() {
  const user = await requireRole("STUDENT");
  const { allRecords, latestPerSubject } = await getStudentSubjectRecords(user.id);

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/subjects")}
      title="My Subjects"
    >
      <div className="space-y-6">
        {/* Latest per subject */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Latest Subject Performance</CardTitle>
            <CardDescription>
              Subjects with attendance below 75% or marks below 40 are highlighted.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {latestPerSubject.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No academic records found. Check back once your data has been imported.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Attendance</TableHead>
                    <TableHead className="text-right">Marks</TableHead>
                    <TableHead className="text-right">Assignments</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {latestPerSubject.map((r) => {
                    const weak = isWeak(r.attendancePct, r.internalMarks);
                    const assignRate =
                      r.assignmentsTotal > 0
                        ? `${r.assignmentsSubmitted}/${r.assignmentsTotal}`
                        : "N/A";
                    return (
                      <TableRow
                        key={r.subjectId}
                        className={weak ? "bg-amber-50/40 dark:bg-amber-950/20" : ""}
                      >
                        <TableCell className="font-medium">
                          <span className="block text-sm">{r.subject.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {r.subject.code}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{r.period}</TableCell>
                        <TableCell className="text-right text-sm">
                          <span
                            className={
                              r.attendancePct < 75
                                ? "text-amber-700 dark:text-amber-400 font-semibold"
                                : ""
                            }
                          >
                            {r.attendancePct.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          <span
                            className={
                              r.internalMarks < 40
                                ? "text-amber-700 dark:text-amber-400 font-semibold"
                                : ""
                            }
                          >
                            {r.internalMarks.toFixed(1)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {assignRate}
                        </TableCell>
                        <TableCell>
                          {weak && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-amber-400 text-amber-700 dark:text-amber-400"
                            >
                              Needs attention
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Attendance calculator */}
        {latestPerSubject.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Attendance Calculator</CardTitle>
              <CardDescription>
                Find out how many lectures you need to attend to reach your target.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceCalculator
                subjects={latestPerSubject.map((r) => ({
                  subjectId: r.subjectId,
                  subjectCode: r.subject.code,
                  subjectName: r.subject.name,
                  period: r.period,
                  attendancePct: r.attendancePct,
                  internalMarks: r.internalMarks,
                  assignmentsSubmitted: r.assignmentsSubmitted,
                  assignmentsTotal: r.assignmentsTotal,
                }))}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </PortalShell>
  );
}

export default function StudentSubjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Loading your subjects…</div>
      }
    >
      <SubjectsContent />
    </Suspense>
  );
}
