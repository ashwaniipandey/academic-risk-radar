import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentSubjectRecords } from "@/lib/student/queries";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import {
  computeOverallAttendance,
  computeSubjectAttendance,
  type AttendanceBand,
} from "@/lib/attendance";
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

function bandBadgeStyle(band: AttendanceBand): string {
  switch (band) {
    case "CRITICAL":
      return "border-rose-400/35 bg-rose-500/15 text-rose-300";
    case "WARNING":
      return "border-amber-400/35 bg-amber-400/15 text-amber-300";
    case "SAFE":
      return "border-emerald-400/35 bg-emerald-500/15 text-emerald-300";
  }
}

function bandShortLabel(band: AttendanceBand): string {
  switch (band) {
    case "CRITICAL":
      return "CRITICAL";
    case "WARNING":
      return "WARNING";
    case "SAFE":
      return "SAFE";
  }
}

async function SubjectsContent() {
  const user = await requireRole("STUDENT");
  const [{ latestPerSubject }, settings] = await Promise.all([
    getStudentSubjectRecords(user.id),
    getOrCreateRiskSettings(),
  ]);

  const targetPct = settings.limits.attendancePct ?? 75;
  const passMark = settings.limits.passMarksPct ?? 40;

  const overall = computeOverallAttendance(
    latestPerSubject.map((r) => ({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    })),
    targetPct
  );

  const overallBadgeText =
    overall.totalSubjects === 0
      ? "NO DATA"
      : overall.band === "CRITICAL"
        ? "CRITICAL (<50%)"
        : overall.band === "WARNING"
          ? `BELOW ${targetPct}%`
          : `SAFE (≥${targetPct}%)`;

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/subjects")}
      title="My Subjects"
    >
      <div className="space-y-6">
        {/* Overall Attendance Summary Bento Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Overall Attendance</CardDescription>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="font-mono text-2xl">
                  {overall.totalSubjects > 0
                    ? `${overall.overallAttendancePct.toFixed(1)}%`
                    : "—"}
                </CardTitle>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-mono ${
                    overall.totalSubjects > 0
                      ? bandBadgeStyle(overall.band)
                      : "border-white/15 text-muted-foreground"
                  }`}
                >
                  {overallBadgeText}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {overall.totalSubjects === 0
                ? "Waiting for imported records"
                : overall.isExact
                  ? "Exact weighted lecture aggregate"
                  : "Average of reported percentages"}
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Total Subjects</CardDescription>
              <CardTitle className="font-mono text-2xl">
                {overall.totalSubjects}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {overall.subjectsBelowTargetCount > 0 ? (
                <span className="text-amber-300 font-medium">
                  {overall.subjectsBelowTargetCount} subject
                  {overall.subjectsBelowTargetCount === 1 ? "" : "s"} below{" "}
                  {targetPct}%
                </span>
              ) : overall.totalSubjects > 0 ? (
                <span className="text-emerald-300">All subjects on track</span>
              ) : (
                "No subjects tracked yet"
              )}
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Classes Attended / Held</CardDescription>
              <CardTitle className="font-mono text-2xl">
                {overall.totalLecturesHeld > 0
                  ? `${overall.totalLecturesAttended} / ${overall.totalLecturesHeld}`
                  : "Not logged yet"}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {overall.totalLecturesHeld > 0
                ? `Exact across ${overall.exactSubjectCount} subject${overall.exactSubjectCount === 1 ? "" : "s"}`
                : "Legacy percentage-only records"}
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Target Action ({targetPct}%)</CardDescription>
              <CardTitle className="text-base font-semibold leading-snug">
                {overall.isExact ? (
                  overall.neededForTarget != null && overall.neededForTarget > 0 ? (
                    <span className="text-[#ECF59B]">
                      Attend next {overall.neededForTarget} lecture
                      {overall.neededForTarget === 1 ? "" : "s"}
                    </span>
                  ) : (
                    <span className="text-emerald-300">
                      Safe buffer: can miss up to {overall.canMiss} lecture
                      {overall.canMiss === 1 ? "" : "s"}
                    </span>
                  )
                ) : (
                  <span className="text-muted-foreground">
                    Use calculator below
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {overall.isExact
                ? overall.neededForTarget && overall.neededForTarget > 0
                  ? `Consecutive lectures needed for ${targetPct}%`
                  : `While keeping overall ≥ ${targetPct}%`
                : "Prefill lecture counts manually"}
            </CardContent>
          </Card>
        </div>

        {/* Subject-Wise Attendance & Marks Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Subject-Wise Attendance &amp; Marks
            </CardTitle>
            <CardDescription>
              Latest period per subject. Attendance below {targetPct}% or
              marks below {passMark}% are flagged.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {latestPerSubject.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No academic records found. Check back once your data has been
                imported.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Classes Held</TableHead>
                    <TableHead className="text-right">Attended</TableHead>
                    <TableHead className="text-right">Attendance %</TableHead>
                    <TableHead className="text-right">Marks</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-right">Assignments</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {latestPerSubject.map((r) => {
                    const subj = computeSubjectAttendance(
                      {
                        lecturesHeld: r.lecturesHeld,
                        lecturesAttended: r.lecturesAttended,
                        attendancePct: r.attendancePct,
                      },
                      targetPct
                    );
                    const weakMarks = r.internalMarks < passMark;
                    const weak = subj.band !== "SAFE" || weakMarks;
                    const assignRate =
                      r.assignmentsTotal > 0
                        ? `${r.assignmentsSubmitted}/${r.assignmentsTotal}`
                        : "N/A";
                    const maxMarks = r.maxMarks ?? 100;

                    return (
                      <TableRow
                        key={r.subjectId}
                        className={weak ? "bg-amber-400/[0.06]" : ""}
                      >
                        <TableCell className="font-medium">
                          <span className="block text-sm">{r.subject.name}</span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {r.subject.code} · {r.period}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          {subj.lecturesHeld !== null ? subj.lecturesHeld : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          {subj.lecturesAttended !== null
                            ? subj.lecturesAttended
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="outline"
                            className={`font-mono text-[11px] ${bandBadgeStyle(subj.band)}`}
                          >
                            {subj.attendancePct.toFixed(1)}% ·{" "}
                            {bandShortLabel(subj.band)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          <span
                            className={
                              weakMarks ? "text-amber-300 font-semibold" : ""
                            }
                          >
                            {r.internalMarks.toFixed(1)} / {maxMarks.toFixed(0)}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          {r.grade ? (
                            <Badge variant="secondary" className="font-mono text-[11px]">
                              {r.grade}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-muted-foreground">
                          {assignRate}
                        </TableCell>
                        <TableCell>
                          {weak ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-amber-400/35 bg-amber-400/15 text-amber-300"
                            >
                              Needs attention
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                            >
                              On track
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
                Subject lecture counts are prefilled automatically when
                available. Adjust numbers to simulate scenarios.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceCalculator
                defaultTarget={targetPct}
                subjects={latestPerSubject.map((r) => ({
                  subjectId: r.subjectId,
                  subjectCode: r.subject.code,
                  subjectName: r.subject.name,
                  period: r.period,
                  attendancePct: r.attendancePct,
                  lecturesHeld: r.lecturesHeld,
                  lecturesAttended: r.lecturesAttended,
                  internalMarks: r.internalMarks,
                  maxMarks: r.maxMarks,
                  grade: r.grade,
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
        <RadarLoader label="LOADING SUBJECT ANALYTICS..." showSkeletons />
      }
    >
      <SubjectsContent />
    </Suspense>
  );
}
