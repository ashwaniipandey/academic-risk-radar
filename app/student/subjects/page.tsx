import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentSubjectRecords } from "@/lib/student/queries";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { getOrCreateRiskSettings } from "@/lib/risk/service";
import {
  computeOverallAttendance,
  computeOverallCompensatedAttendance,
  computeSubjectAttendance,
  computeSubjectCompensatedAttendance,
  computeTermAttendanceHistory,
  deriveDisplayLectureCounts,
  deriveStandingGrade,
  detectStudentBacklogs,
  type AttendanceBand,
} from "@/lib/attendance";
import { getApprovedExemptionCredits } from "@/lib/exemptions";
import { PortalShell } from "@/components/portal-shell";
import { AttendanceCalculator } from "@/app/student/subjects/attendance-calculator";
import { BacklogAlertBanner } from "@/components/student/backlog-alert-banner";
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
  TableFooter,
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
  const [{ allRecords, latestPerSubject }, settings, fullProfile, approvedCredits] =
    await Promise.all([
      getStudentSubjectRecords(user.id),
      getOrCreateRiskSettings(),
      getStudentFullProfile(user, user.id),
      getApprovedExemptionCredits(user.id),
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

  const compensatedOverall = computeOverallCompensatedAttendance(
    latestPerSubject.map((r) => ({
      subjectId: r.subjectId,
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      period: r.period,
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    })),
    approvedCredits,
    targetPct
  );

  // Compute display totals across all latest subjects (never showing dashes)
  const displayRows = latestPerSubject.map((r) => {
    const subj = computeSubjectAttendance(
      {
        lecturesHeld: r.lecturesHeld,
        lecturesAttended: r.lecturesAttended,
        attendancePct: r.attendancePct,
      },
      targetPct
    );
    const subjCompensated = computeSubjectCompensatedAttendance(
      {
        subjectCode: r.subject.code,
        lecturesHeld: r.lecturesHeld,
        lecturesAttended: r.lecturesAttended,
        attendancePct: r.attendancePct,
      },
      approvedCredits,
      targetPct
    );
    const displayCounts = deriveDisplayLectureCounts({
      lecturesHeld: r.lecturesHeld,
      lecturesAttended: r.lecturesAttended,
      attendancePct: r.attendancePct,
    });
    const maxMarks = r.maxMarks && r.maxMarks > 0 ? r.maxMarks : 100;
    const marksPct = Math.round((r.internalMarks / maxMarks) * 1000) / 10;
    const grade = deriveStandingGrade(r.internalMarks, maxMarks, r.grade);
    return {
      record: r,
      subj,
      subjCompensated,
      displayCounts,
      maxMarks,
      marksPct,
      grade,
    };
  });

  const totalClassesHeld = displayRows.reduce(
    (sum, item) => sum + item.displayCounts.lecturesHeld,
    0
  );
  const totalClassesAttended = displayRows.reduce(
    (sum, item) => sum + item.displayCounts.lecturesAttended,
    0
  );
  const footerAggregatePct =
    totalClassesHeld > 0
      ? Math.round((totalClassesAttended / totalClassesHeld) * 1000) / 10
      : overall.overallAttendancePct;
  const footerBand: AttendanceBand =
    displayRows.length === 0
      ? "SAFE"
      : footerAggregatePct < 50
        ? "CRITICAL"
        : footerAggregatePct < targetPct
          ? "WARNING"
          : "SAFE";

  const totalInternalMarks = displayRows.reduce(
    (sum, item) => sum + item.record.internalMarks,
    0
  );
  const totalMaxMarks = displayRows.reduce(
    (sum, item) => sum + item.maxMarks,
    0
  );

  const termHistory = computeTermAttendanceHistory(
    allRecords.map((r) => ({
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

  const backlog = detectStudentBacklogs(
    latestPerSubject.map((r) => ({
      subjectCode: r.subject.code,
      subjectName: r.subject.name,
      internalMarks: r.internalMarks,
      maxMarks: r.maxMarks,
      grade: r.grade,
    })),
    fullProfile?.semesterResults ?? [],
    passMark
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
        <BacklogAlertBanner backlog={backlog} />

        {/* Overall Attendance Summary Bento Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Overall Attendance</CardDescription>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="font-mono text-2xl">
                  {overall.totalSubjects > 0
                    ? `${overall.overallAttendancePct.toFixed(1)}%`
                    : "0.0%"}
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
                  : "Derived aggregate across subjects"}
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
                {`${totalClassesAttended} / ${totalClassesHeld}`}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {overall.isExact
                ? `Exact across ${overall.exactSubjectCount} subject${overall.exactSubjectCount === 1 ? "" : "s"}`
                : "Includes derived lecture counts"}
            </CardContent>
          </Card>

          <Card className="card-raised">
            <CardHeader className="pb-2">
              <CardDescription>Target Action ({targetPct}%)</CardDescription>
              <CardTitle className="text-base font-semibold leading-snug">
                {overall.totalSubjects > 0 && totalClassesHeld > 0 ? (
                  overall.neededForTarget != null && overall.neededForTarget > 0 ? (
                    <span className="text-[#ECF59B]">
                      Attend next {overall.neededForTarget} lecture
                      {overall.neededForTarget === 1 ? "" : "s"}
                    </span>
                  ) : (
                    <span className="text-emerald-300">
                      Safe buffer: miss up to {overall.canMiss} lecture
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
                : "Simulate scenarios below"}
            </CardContent>
          </Card>
        </div>

        {compensatedOverall.compensatedLectures > 0 && (
          <Card className="border-[#86EFAC]/25 bg-[#111116]">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
              <div className="flex items-center gap-2 text-[#86EFAC]">
                <span className="inline-block h-2 w-2 rounded-full bg-[#86EFAC]" />
                <span className="font-semibold">
                  Approved OD / Medical Leave Compensation Applied (+
                  {compensatedOverall.compensatedLectures} lecture
                  {compensatedOverall.compensatedLectures === 1 ? "" : "s"})
                </span>
              </div>
              <div className="font-mono text-white/80">
                Raw:{" "}
                <span className="text-white">
                  {compensatedOverall.rawPct.toFixed(1)}%
                </span>{" "}
                → Effective:{" "}
                <span className="font-bold text-[#86EFAC]">
                  {compensatedOverall.compensatedPct.toFixed(1)}%
                </span>{" "}
                ({compensatedOverall.effectiveAttended}/
                {compensatedOverall.rawHeld} lectures)
              </div>
            </CardContent>
          </Card>
        )}

        {/* Subject-Wise Attendance & Marks Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Subject-Wise Attendance &amp; Term Marks Breakdown
            </CardTitle>
            <CardDescription>
              Latest period per subject. Attendance below {targetPct}%, marks
              below {passMark}%, or grade F are flagged for remedial review.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {displayRows.length === 0 ? (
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
                    <TableHead className="text-right">Term / Total Marks</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-right">Assignments</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayRows.map(
                    ({ record: r, subj, displayCounts, maxMarks, marksPct, grade }) => {
                      const isBacklogGrade = grade === "F" || marksPct < passMark;
                      const weak = subj.band !== "SAFE" || isBacklogGrade;
                      const assignRate =
                        r.assignmentsTotal > 0
                          ? `${r.assignmentsSubmitted}/${r.assignmentsTotal}`
                          : "0/0";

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
                          <TableCell className="text-right font-mono text-sm text-white/85">
                            {displayCounts.lecturesHeld}
                            {displayCounts.isDerived && (
                              <span className="ml-1 text-[10px] text-white/40">
                                est.
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-white/85">
                            {displayCounts.lecturesAttended}
                            {displayCounts.isDerived && (
                              <span className="ml-1 text-[10px] text-white/40">
                                est.
                              </span>
                            )}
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
                          <TableCell className="text-right font-mono text-xs">
                            <div
                              className={
                                isBacklogGrade
                                  ? "text-[#FF8C73] font-semibold"
                                  : "text-white font-medium"
                              }
                            >
                              {r.internalMarks.toFixed(1)} / {maxMarks.toFixed(0)}
                            </div>
                            <div className="text-[11px] text-white/50">
                              Assessment: {marksPct.toFixed(1)}%
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={isBacklogGrade ? "outline" : "secondary"}
                              className={`font-mono text-[11px] ${
                                isBacklogGrade
                                  ? "border-[#FF8C73]/45 bg-[#FF8C73]/15 text-[#FF8C73]"
                                  : ""
                              }`}
                            >
                              {grade}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm text-muted-foreground">
                            {assignRate}
                          </TableCell>
                          <TableCell>
                            {isBacklogGrade ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-[#FF8C73]/45 bg-[#FF8C73]/15 text-[#FF8C73]"
                              >
                                Re-appear / Backlog
                              </Badge>
                            ) : weak ? (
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
                    }
                  )}
                </TableBody>
                <TableFooter>
                  <TableRow className="bg-[#16161E] font-semibold text-white">
                    <TableCell className="font-display text-xs uppercase tracking-wider text-[#ECF59B]">
                      Aggregate Total ({displayRows.length} Subjects)
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-white">
                      {totalClassesHeld}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-white">
                      {totalClassesAttended}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="outline"
                        className={`font-mono text-[11px] ${bandBadgeStyle(footerBand)}`}
                      >
                        {footerAggregatePct.toFixed(1)}% ·{" "}
                        {bandShortLabel(footerBand)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-white/85">
                      {totalInternalMarks.toFixed(1)} / {totalMaxMarks.toFixed(0)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs text-white/60">
                      {totalMaxMarks > 0
                        ? `${((totalInternalMarks / totalMaxMarks) * 100).toFixed(1)}%`
                        : "—"}
                    </TableCell>
                    <TableCell />
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-mono ${bandBadgeStyle(footerBand)}`}
                      >
                        {footerBand === "SAFE"
                          ? `SAFE (≥${targetPct}%)`
                          : `BELOW ${targetPct}%`}
                      </Badge>
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Attendance calculator */}
        {latestPerSubject.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Attendance Calculator (Attend vs. Safe Skip Allowance)
              </CardTitle>
              <CardDescription>
                Calculate consecutive lectures needed to recover or upcoming classes
                you can safely miss across the Overall Aggregate or any subject.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AttendanceCalculator
                defaultTarget={targetPct}
                overallTotals={{
                  held: totalClassesHeld,
                  attended: totalClassesAttended,
                }}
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

        {/* Term-wise Historical Attendance & Semester Results */}
        {(termHistory.length > 0 ||
          (fullProfile && fullProfile.semesterResults.length > 0)) && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Term-Wise Historical Attendance &amp; Semester Record
              </CardTitle>
              <CardDescription>
                Aggregate attendance across recorded academic periods and semester TGPA history.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {termHistory.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {termHistory.map((term) => (
                    <div
                      key={term.period}
                      className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#ECF59B]">
                          Period {term.period}
                        </span>
                        <Badge
                          variant="outline"
                          className={`font-mono text-[10px] ${bandBadgeStyle(term.band)}`}
                        >
                          {term.overallAttendancePct.toFixed(1)}% ·{" "}
                          {bandShortLabel(term.band)}
                        </Badge>
                      </div>
                      <p className="font-mono text-xs text-white/75">
                        {term.totalLecturesAttended} / {term.totalLecturesHeld} classes ·{" "}
                        {term.totalSubjects} subject(s)
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {fullProfile && fullProfile.semesterResults.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {fullProfile.semesterResults.map((sem) => (
                    <div
                      key={sem.id}
                      className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">
                          {sem.semester}
                        </span>
                        <Badge
                          variant="outline"
                          className={`font-mono text-[10px] ${
                            sem.backlogs > 0
                              ? "border-[#FF8C73]/40 bg-[#FF8C73]/10 text-[#FF8C73]"
                              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                          }`}
                        >
                          {sem.backlogs > 0
                            ? `${sem.backlogs} Backlog(s)`
                            : "0 Backlogs"}
                        </Badge>
                      </div>
                      <p className="font-mono text-sm font-semibold text-[#ECF59B]">
                        TGPA {sem.tgpa.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-white/50">
                        Credits earned: {sem.creditsEarned ?? "—"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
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
