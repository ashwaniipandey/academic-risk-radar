import { Suspense } from "react";
import { Download } from "lucide-react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentHomeData } from "@/lib/student/queries";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import {
  deriveDisplayLectureCounts,
  deriveStandingGrade,
  detectStudentBacklogs,
} from "@/lib/attendance";
import { BacklogAlertBanner } from "@/components/student/backlog-alert-banner";
import { PortalShell } from "@/components/portal-shell";
import { RiskBadge } from "@/components/risk-badge";
import { StudentAlertBell } from "@/app/student/student-alert-bell";
import { StudentRiskChart } from "@/app/student/student-risk-chart";
import { getSuggestion, inferSuggestionType } from "@/lib/suggestions";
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
import { Badge } from "@/components/ui/badge";

const LEVEL_MESSAGES: Record<string, string> = {
  LOW: "You're on track! Keep up the great work.",
  MEDIUM: "Let's work on a few areas together — small steps make a big difference.",
  HIGH: "Your mentor is here to support you. You're not alone in this.",
};

function assignmentRate(submitted: number, total: number): string {
  if (total === 0) return "N/A";
  return `${submitted}/${total} (${Math.round((submitted / total) * 100)}%)`;
}

function isWeak(attendancePct: number, internalMarks: number): boolean {
  return attendancePct < 75 || internalMarks < 40;
}

async function StudentHomeContent() {
  const user = await requireRole("STUDENT");
  const [data, fullProfile] = await Promise.all([
    getStudentHomeData(user.id),
    getStudentFullProfile(user, user.id),
  ]);

  const sp = fullProfile?.studentProfile;
  const latestSem =
    fullProfile && fullProfile.semesterResults.length > 0
      ? fullProfile.semesterResults[fullProfile.semesterResults.length - 1]
      : null;
  const att = fullProfile?.overallAttendance;
  const activeDisciplineCount =
    fullProfile?.disciplineRecords.filter(
      (d) => d.status === "ACTIVE" || d.status === "UNDER_REVIEW"
    ).length ?? 0;

  const latestRisk = data.latestRisk;
  const level = (latestRisk?.level ?? "LOW") as "LOW" | "MEDIUM" | "HIGH";
  const reasons = Array.isArray(latestRisk?.reasons)
    ? (latestRisk.reasons as string[])
    : [];

  const backlog = detectStudentBacklogs(
    data.subjectRecords.map((r) => ({
      subjectCode: r.subjectCode,
      subjectName: r.subjectName,
      internalMarks: r.internalMarks,
      maxMarks: r.maxMarks,
      grade: r.grade,
    })),
    fullProfile?.semesterResults ?? []
  );

  const navItems = getStudentNavItems("/student");

  // Build a custom PortalShell header with the student alert bell
  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={navItems}
      title="Student Portal"
      alerts={undefined}
      studentAlerts={data.alerts}
    >
      <div className="space-y-6">
        <BacklogAlertBanner backlog={backlog} />

        {/* Compact My Academic & Campus Profile Strip */}
        <Card>
          <CardHeader className="pb-3 flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">My Academic &amp; Campus Profile</CardTitle>
              <CardDescription>
                {sp?.regNo ? `Reg No: ${sp.regNo} · ` : ""}
                {data.user?.department ?? "Department N/A"}
                {sp?.section ? ` · Section ${sp.section}` : ""}
              </CardDescription>
            </div>
            <a
              href={`/api/students/${user.id}/report`}
              className="inline-flex items-center gap-2 rounded-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold text-xs px-4 py-2 transition-colors"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download My Report (PDF)
            </a>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <p className="text-[11px] font-mono uppercase text-muted-foreground">
                CGPA &amp; Latest TGPA
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-white">
                {sp?.cgpa != null ? `${sp.cgpa.toFixed(2)} / 10` : "Not recorded"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {latestSem
                  ? `TGPA ${latestSem.tgpa.toFixed(2)} (${latestSem.semester})`
                  : "No semester TGPA yet"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <p className="text-[11px] font-mono uppercase text-muted-foreground">
                Overall Attendance
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-white">
                {att && att.totalSubjects > 0
                  ? `${att.overallAttendancePct.toFixed(1)}%`
                  : "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {att && att.totalSubjects > 0
                  ? `${att.band} · ${att.totalSubjects} subject(s)`
                  : "Waiting for records"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <p className="text-[11px] font-mono uppercase text-muted-foreground">
                Campus Residence
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                {sp?.residenceType === "HOSTELLER" ? "Hosteller" : "Day Scholar"}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {sp?.residenceType === "HOSTELLER"
                  ? [sp.hostelName, sp.roomNumber ? `Room ${sp.roomNumber}` : null]
                      .filter(Boolean)
                      .join(", ") || "Campus Hostel"
                  : "Off-campus / Commuter"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090B] p-3">
              <p className="text-[11px] font-mono uppercase text-muted-foreground">
                UMC &amp; Discipline
              </p>
              <div className="mt-1.5">
                {activeDisciplineCount > 0 ? (
                  <Badge
                    variant="outline"
                    className="border-rose-400/35 bg-rose-500/15 text-rose-300 font-mono text-xs"
                  >
                    {activeDisciplineCount} Active Case(s)
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-emerald-400/35 bg-emerald-500/15 text-emerald-300 font-mono text-xs"
                  >
                    Clear Standing
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {fullProfile?.disciplineRecords.length ?? 0} total record(s)
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Status Card */}
        <Card className="card-raised">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">My Academic Status</CardTitle>
            <CardDescription>Based on your latest available data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {latestRisk ? (
              <>
                <div className="flex items-center gap-3">
                  <RiskBadge level={level} />
                  <span className="text-sm font-medium">
                    Score: {Math.round(latestRisk.score)}/100
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{LEVEL_MESSAGES[level]}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No risk data yet — check back after your records are imported.
              </p>
            )}
          </CardContent>
        </Card>

        {/* 6-month trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">My Progress — Last 6 Months</CardTitle>
          </CardHeader>
          <CardContent>
            <StudentRiskChart data={data.riskHistory} />
          </CardContent>
        </Card>

        {/* Reasons + Suggestions */}
        {reasons.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Areas to Work On</CardTitle>
              <CardDescription>
                Each area has a suggestion to help you improve.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {reasons.map((reason, i) => {
                  const type = inferSuggestionType(reason);
                  const suggestion = getSuggestion(reason, type);
                  return (
                    <li key={i} className="rounded-md border border-border p-3 space-y-1">
                      <p className="text-sm font-medium text-foreground">{reason}</p>
                      <p className="text-xs text-muted-foreground">
                        💡 {suggestion}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Weak subjects */}
        {data.subjectRecords.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">My Subjects Overview</CardTitle>
              <CardDescription>
                Subjects highlighted in amber need a little extra attention.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Attendance</TableHead>
                    <TableHead className="text-right">Term / Total Marks</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-right">Assignments</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.subjectRecords.map((r) => {
                    const counts = deriveDisplayLectureCounts({
                      lecturesHeld: r.lecturesHeld,
                      lecturesAttended: r.lecturesAttended,
                      attendancePct: r.attendancePct,
                    });
                    const maxMarks = r.maxMarks && r.maxMarks > 0 ? r.maxMarks : 100;
                    const marksPct = Math.round((r.internalMarks / maxMarks) * 1000) / 10;
                    const grade = deriveStandingGrade(r.internalMarks, maxMarks, r.grade);
                    const isBacklog = grade === "F" || marksPct < 40;
                    const weak = isWeak(r.attendancePct, marksPct) || isBacklog;
                    return (
                      <TableRow
                        key={r.subjectId}
                        className={weak ? "bg-amber-400/[0.06]" : ""}
                      >
                        <TableCell className="font-medium">
                          <span className="block text-sm">{r.subjectName}</span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {r.subjectCode} · {r.period}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          <span className={r.attendancePct < 75 ? "text-amber-300 font-semibold font-mono" : "font-mono"}>
                            {r.attendancePct.toFixed(1)}%
                          </span>
                          <span className="block font-mono text-[11px] text-muted-foreground">
                            {counts.lecturesAttended}/{counts.lecturesHeld} lec
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          <span className={isBacklog ? "text-[#FF8C73] font-semibold" : "text-white"}>
                            {r.internalMarks.toFixed(1)} / {maxMarks.toFixed(0)}
                          </span>
                          <span className="block text-[11px] text-muted-foreground">
                            {marksPct.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={isBacklog ? "outline" : "secondary"}
                            className={`font-mono text-[11px] ${
                              isBacklog
                                ? "border-[#FF8C73]/45 bg-[#FF8C73]/15 text-[#FF8C73]"
                                : ""
                            }`}
                          >
                            {grade}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {assignmentRate(r.assignmentsSubmitted, r.assignmentsTotal)}
                        </TableCell>
                        <TableCell>
                          {isBacklog ? (
                            <Badge variant="outline" className="text-[10px] border-[#FF8C73]/45 bg-[#FF8C73]/15 text-[#FF8C73]">
                              Re-appear / Backlog
                            </Badge>
                          ) : weak ? (
                            <Badge variant="outline" className="text-[10px] border-amber-400/35 bg-amber-400/15 text-amber-300">
                              Needs attention
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                              On track
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Open action items teaser */}
        {data.openActionItems.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Pending Action Items</CardTitle>
              <CardDescription>
                You have {data.openActionItems.length} open item
                {data.openActionItems.length !== 1 ? "s" : ""}.{" "}
                <a href="/student/action-plan" className="underline text-primary">
                  View all →
                </a>
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {/* Meetings & mentor support */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Mentor Meetings</CardTitle>
            <CardDescription>
              View upcoming sessions, shared mentor notes, or request a meeting.{" "}
              <a href="/student/meetings" className="underline text-primary">
                Go to Meetings →
              </a>
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function StudentHomePage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING STUDENT DASHBOARD..." showSkeletons />
      }
    >
      <StudentHomeContent />
    </Suspense>
  );
}
