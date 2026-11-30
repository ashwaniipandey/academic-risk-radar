import Link from "next/link";
import type {
  DisciplineCategory,
  DisciplineSeverity,
  DisciplineStatus,
  NoteVisibility,
  Role,
  TaskStatus,
} from "@prisma/client";
import {
  AlertTriangle,
  Building2,
  ClipboardCheck,
  Download,
  FileText,
  Home,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { StudentFullProfile } from "@/lib/students/full-profile";
import { computeSubjectAttendance, type AttendanceBand } from "@/lib/attendance";
import { RiskBadge } from "@/components/risk-badge";
import { RiskTrendChart } from "@/app/mentor/students/[id]/risk-trend-chart";
import { Badge } from "@/components/ui/badge";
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

interface StudentFullProfileProps {
  profile: StudentFullProfile;
  viewerRole: Role;
  reportUrl?: string;
  backHref?: string;
  backLabel?: string;
  extraSlot?: React.ReactNode;
}

function attendanceBandClass(band: AttendanceBand): string {
  switch (band) {
    case "CRITICAL":
      return "border-rose-400/35 bg-rose-500/15 text-rose-300";
    case "WARNING":
      return "border-amber-400/35 bg-amber-400/15 text-amber-300";
    case "SAFE":
      return "border-emerald-400/35 bg-emerald-500/15 text-emerald-300";
  }
}

function disciplineCategoryClass(cat: DisciplineCategory): string {
  if (cat === "UMC" || cat === "MISCONDUCT") {
    return "border-rose-400/40 bg-rose-500/15 text-rose-300";
  }
  if (cat === "ATTENDANCE_WARNING") {
    return "border-amber-400/40 bg-amber-400/15 text-amber-300";
  }
  return "border-[#FF8C73]/40 bg-[#FF8C73]/15 text-[#FF8C73]";
}

function disciplineSeverityClass(sev: DisciplineSeverity): string {
  switch (sev) {
    case "CRITICAL":
    case "HIGH":
      return "border-rose-400/35 bg-rose-500/15 text-rose-300";
    case "MEDIUM":
      return "border-amber-400/35 bg-amber-400/15 text-amber-300";
    case "LOW":
      return "border-white/15 bg-white/10 text-white/80";
  }
}

function disciplineStatusClass(st: DisciplineStatus): string {
  switch (st) {
    case "ACTIVE":
      return "border-rose-400/35 bg-rose-500/15 text-rose-300";
    case "UNDER_REVIEW":
      return "border-amber-400/35 bg-amber-400/15 text-amber-300";
    case "RESOLVED":
      return "border-emerald-400/35 bg-emerald-500/15 text-emerald-300";
  }
}

function taskStatusClass(st: TaskStatus): string {
  switch (st) {
    case "COMPLETED":
      return "border-emerald-400/35 bg-emerald-500/15 text-emerald-300";
    case "IN_PROGRESS":
      return "border-[#C8B6FF]/35 bg-[#C8B6FF]/15 text-[#C8B6FF]";
    case "PENDING":
      return "border-amber-400/35 bg-amber-400/15 text-amber-300";
  }
}

function noteVisibilityClass(vis: NoteVisibility): string {
  switch (vis) {
    case "FACULTY_ONLY":
      return "border-rose-400/35 bg-rose-500/15 text-rose-300";
    case "MENTOR_AND_HOD":
      return "border-[#C8B6FF]/35 bg-[#C8B6FF]/15 text-[#C8B6FF]";
    case "SHARED_WITH_STUDENT":
      return "border-[#ECF59B]/35 bg-[#ECF59B]/15 text-[#ECF59B]";
  }
}

export function StudentFullProfile({
  profile,
  viewerRole,
  reportUrl,
  backHref,
  backLabel = "Back",
  extraSlot,
}: StudentFullProfileProps) {
  const { student, studentProfile: sp, overallAttendance: att } = profile;
  const pdfHref = reportUrl ?? `/api/students/${student.id}/report`;

  const activeDiscipline = profile.disciplineRecords.filter(
    (d) => d.status === "ACTIVE" || d.status === "UNDER_REVIEW"
  );
  const hasActiveUmc = activeDiscipline.some((d) => d.category === "UMC");

  const latestSem =
    profile.semesterResults.length > 0
      ? profile.semesterResults[profile.semesterResults.length - 1]
      : null;
  const totalBacklogs = profile.semesterResults.reduce(
    (sum, s) => sum + s.backlogs,
    0
  );

  const trendData = profile.riskHistory.map((rs) => ({
    date: rs.createdAt.slice(0, 10),
    score: rs.score,
  }));

  const currentSemester =
    sp?.currentSemester ?? profile.enrollments[0]?.semester ?? "—";

  const residenceText = sp
    ? sp.residenceType === "HOSTELLER"
      ? `Hosteller${sp.hostelName ? ` — ${sp.hostelName}` : ""}${sp.roomNumber ? `, Room ${sp.roomNumber}` : ""}`
      : "Day Scholar / Outsider"
    : "Day Scholar / Not recorded";

  return (
    <div className="space-y-6">
      {/* 1. UMC / Discipline Alert Banner */}
      {activeDiscipline.length > 0 && (
        <div
          role="alert"
          className="rounded-[20px] border border-rose-400/40 bg-rose-500/15 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/20 text-rose-300 shrink-0">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-rose-200">
                Active UMC / Discipline Case ({activeDiscipline.length})
              </p>
              <p className="text-xs text-rose-200/80">
                {hasActiveUmc
                  ? "Includes an open Unfair Means Case (UMC) requiring faculty & mentor review."
                  : "Active or under-review disciplinary record requires attention."}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-rose-400/40 bg-rose-500/20 text-rose-200 font-mono text-[11px]"
          >
            {hasActiveUmc ? "UMC FLAGGED" : "DISCIPLINE WATCH"}
          </Badge>
        </div>
      )}

      {/* 2. Identity & Standing Header Card */}
      <Card>
        <CardHeader className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <CardTitle className="font-display text-xl sm:text-2xl">
                {student.name}
              </CardTitle>
              {sp?.regNo && (
                <Badge
                  variant="outline"
                  className="font-mono text-xs border-[#ECF59B]/35 bg-[#ECF59B]/10 text-[#ECF59B]"
                >
                  {sp.regNo}
                </Badge>
              )}
              {profile.latestRisk ? (
                <div className="inline-flex items-center gap-2">
                  <RiskBadge level={profile.latestRisk.level} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {Math.round(profile.latestRisk.score)}/100
                  </span>
                </div>
              ) : (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  Unscored
                </Badge>
              )}
            </div>

            <CardDescription className="text-xs sm:text-sm">
              {student.email} · {student.department ?? "No department"} ·
              Section: {sp?.section ?? "—"} · Batch: {sp?.batch ?? "—"} ·
              Semester: {currentSemester} · Mentor:{" "}
              {student.mentor ? student.mentor.name : "Unassigned"}
            </CardDescription>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge
                variant="outline"
                className={
                  sp?.residenceType === "HOSTELLER"
                    ? "border-[#C8B6FF]/35 bg-[#C8B6FF]/15 text-[#C8B6FF] text-xs gap-1.5 py-1 px-2.5"
                    : "border-[#FDE68A]/35 bg-[#FDE68A]/15 text-[#FDE68A] text-xs gap-1.5 py-1 px-2.5"
                }
              >
                {sp?.residenceType === "HOSTELLER" ? (
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {residenceText}
              </Badge>

              {(sp?.phone || sp?.guardianName || sp?.guardianPhone) && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#09090B] px-3 py-1 text-xs text-white/75">
                  <Phone className="h-3 w-3 text-[#ECF59B]" aria-hidden="true" />
                  <span>
                    {sp.phone ? `Student: ${sp.phone}` : ""}
                    {sp.phone && (sp.guardianName || sp.guardianPhone)
                      ? " · "
                      : ""}
                    {sp.guardianName || sp.guardianPhone
                      ? `Guardian: ${sp.guardianName ?? "—"} (${sp.guardianPhone ?? "—"})`
                      : ""}
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={pdfHref}
              className="inline-flex items-center gap-2 rounded-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold text-xs sm:text-sm px-4 py-2 transition-colors shadow-sm"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download A-to-Z PDF Report
            </a>
            {backHref && (
              <Link
                href={backHref}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {backLabel}
              </Link>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* 3. Academic & Attendance KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="card-raised">
          <CardHeader className="pb-2">
            <CardDescription>CGPA</CardDescription>
            <CardTitle className="font-mono text-2xl">
              {sp?.cgpa != null ? `${sp.cgpa.toFixed(2)} / 10` : "Not recorded"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {latestSem
              ? `Latest TGPA: ${latestSem.tgpa.toFixed(2)} (${latestSem.semester}) · Backlogs: ${totalBacklogs}`
              : "No semester TGPA imported yet"}
          </CardContent>
        </Card>

        <Card className="card-raised">
          <CardHeader className="pb-2">
            <CardDescription>Overall Attendance</CardDescription>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="font-mono text-2xl">
                {att.totalSubjects > 0
                  ? `${att.overallAttendancePct.toFixed(1)}%`
                  : "—"}
              </CardTitle>
              {att.totalSubjects > 0 && (
                <Badge
                  variant="outline"
                  className={`font-mono text-[10px] ${attendanceBandClass(att.band)}`}
                >
                  {att.band}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {att.totalLecturesHeld > 0
              ? `${att.totalLecturesAttended}/${att.totalLecturesHeld} lectures across ${att.totalSubjects} subjects`
              : `${att.totalSubjects} subject(s) tracked`}
          </CardContent>
        </Card>

        <Card className="card-raised">
          <CardHeader className="pb-2">
            <CardDescription>Risk Score</CardDescription>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <CardTitle className="font-mono text-2xl">
                {profile.latestRisk
                  ? `${Math.round(profile.latestRisk.score)} / 100`
                  : "—"}
              </CardTitle>
              {profile.latestRisk && (
                <RiskBadge level={profile.latestRisk.level} />
              )}
            </div>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground truncate">
            {profile.latestRisk?.reasons[0] ?? "No risk calculation yet"}
          </CardContent>
        </Card>

        <Card className="card-raised">
          <CardHeader className="pb-2">
            <CardDescription>UMC &amp; Discipline</CardDescription>
            <CardTitle
              className={`font-mono text-2xl ${
                activeDiscipline.length > 0
                  ? "text-rose-400"
                  : profile.disciplineRecords.length > 0
                    ? "text-amber-300"
                    : "text-emerald-400"
              }`}
            >
              {profile.disciplineRecords.length === 0
                ? "0 Clear"
                : `${activeDiscipline.length} Active / ${profile.disciplineRecords.length} Total`}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {profile.disciplineRecords.length === 0
              ? "Good standing · No incidents"
              : hasActiveUmc
                ? "UMC flagged on record"
                : "See discipline log below"}
          </CardContent>
        </Card>
      </div>

      {/* 4. Semester-Wise TGPA & Risk Trend */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Semester-Wise TGPA &amp; Backlogs
            </CardTitle>
            <CardDescription>
              Historical semester GPA and credit completion.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {profile.semesterResults.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No semester TGPA results imported yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Semester</TableHead>
                    <TableHead className="text-right">TGPA</TableHead>
                    <TableHead className="text-right">Credits</TableHead>
                    <TableHead className="text-right">Backlogs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profile.semesterResults.map((sem) => (
                    <TableRow key={sem.id}>
                      <TableCell className="font-medium font-mono text-xs">
                        {sem.semester}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold">
                        {sem.tgpa.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {sem.creditsEarned ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        <Badge
                          variant="outline"
                          className={
                            sem.backlogs > 0
                              ? "border-rose-400/35 bg-rose-500/15 text-rose-300"
                              : "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                          }
                        >
                          {sem.backlogs}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Risk Trend &amp; Key Drivers
            </CardTitle>
            <CardDescription>
              Recent recalculation trajectory and top weighted reasons.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <RiskTrendChart data={trendData} />
            {profile.latestRisk && profile.latestRisk.reasons.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-2">
                <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Latest Risk Reasons
                </p>
                <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-white/85">
                  {profile.latestRisk.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 5. Subject-Wise Attendance, Marks & Grades */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Subject-Wise Attendance, Marks &amp; Grades
          </CardTitle>
          <CardDescription>
            Lecture-level attendance, internal assessment scores, letter grades,
            and assignment completion across recorded periods.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {profile.academicRecords.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No academic subject records imported for this student yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-right">Classes Held</TableHead>
                  <TableHead className="text-right">Attended</TableHead>
                  <TableHead className="text-right">Attendance %</TableHead>
                  <TableHead className="text-right">Internal Marks</TableHead>
                  <TableHead className="text-center">Grade</TableHead>
                  <TableHead className="text-right">Assignments</TableHead>
                  <TableHead>Period</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profile.academicRecords.map((rec) => {
                  const sub = computeSubjectAttendance(
                    {
                      lecturesHeld: rec.lecturesHeld,
                      lecturesAttended: rec.lecturesAttended,
                      attendancePct: rec.attendancePct,
                    },
                    profile.targetAttendancePct
                  );
                  const weakMarks = rec.internalMarks < profile.passMarksPct;

                  return (
                    <TableRow key={rec.id}>
                      <TableCell className="font-medium">
                        <span className="block text-sm">{rec.subjectName}</span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {rec.subjectCode}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-muted-foreground">
                        {sub.lecturesHeld ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-muted-foreground">
                        {sub.lecturesAttended ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          className={`font-mono text-[11px] ${attendanceBandClass(sub.band)}`}
                        >
                          {sub.attendancePct.toFixed(1)}% · {sub.band}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        <span
                          className={
                            weakMarks ? "text-amber-300 font-semibold" : ""
                          }
                        >
                          {rec.internalMarks.toFixed(1)} /{" "}
                          {rec.maxMarks.toFixed(0)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {rec.grade ? (
                          <Badge variant="secondary" className="font-mono text-[11px]">
                            {rec.grade}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-muted-foreground">
                        {rec.assignmentsTotal > 0
                          ? `${rec.assignmentsSubmitted}/${rec.assignmentsTotal}`
                          : "N/A"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {rec.period}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 6. UMC & Discipline Log */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#FF8C73]" aria-hidden="true" />
                UMC &amp; Disciplinary Record Log
              </CardTitle>
              <CardDescription>
                Unfair Means Cases (UMC), attendance warnings, and campus
                conduct history.
              </CardDescription>
            </div>
            {profile.disciplineRecords.length === 0 && (
              <Badge
                variant="outline"
                className="border-emerald-400/35 bg-emerald-500/15 text-emerald-300 text-xs gap-1"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Record
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {profile.disciplineRecords.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No UMC or disciplinary records on file.
            </p>
          ) : (
            <div className="space-y-3">
              {profile.disciplineRecords.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] ${disciplineCategoryClass(d.category)}`}
                      >
                        {d.category.replace(/_/g, " ")}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] ${disciplineSeverityClass(d.severity)}`}
                      >
                        {d.severity}
                      </Badge>
                      <span className="text-sm font-semibold text-white">
                        {d.title}
                      </span>
                    </div>
                    <Badge
                      variant="outline"
                      className={`font-mono text-[10px] ${disciplineStatusClass(d.status)}`}
                    >
                      {d.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    {d.description}
                  </p>
                  {d.actionTaken && (
                    <p className="text-xs text-[#ECF59B]">
                      Action taken: {d.actionTaken}
                    </p>
                  )}
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Incident: {d.incidentDate.slice(0, 10)} · Reported by{" "}
                    {d.reportedByName} ({d.reportedByRole})
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 7. Assigned Tasks & Scoped Faculty Notes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#ECF59B]" aria-hidden="true" />
              Assigned Student Tasks
            </CardTitle>
            <CardDescription>
              Follow-up tasks assigned by faculty or mentors.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.studentTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No tasks assigned yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {profile.studentTasks.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-medium text-white">
                        {t.title}
                      </span>
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] ${taskStatusClass(t.status)}`}
                      >
                        {t.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    {t.description && (
                      <p className="text-xs text-muted-foreground">
                        {t.description}
                      </p>
                    )}
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {t.subjectCode ? `${t.subjectCode} · ` : ""}
                      Due {t.dueDate.slice(0, 10)} · Assigned by{" "}
                      {t.assignedByName} ({t.assignedByRole})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#C8B6FF]" aria-hidden="true" />
              Faculty Notes
            </CardTitle>
            <CardDescription>
              {viewerRole === "STUDENT"
                ? "Notes shared with you by your faculty and mentor."
                : `Filtered strictly for ${viewerRole} access scope.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.facultyNotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No notes visible for your role yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {profile.facultyNotes.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-[#09090B] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-medium text-white">
                        {n.title}
                      </span>
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] ${noteVisibilityClass(n.visibility)}`}
                      >
                        {n.visibility.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                      {n.content}
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {n.subjectCode ? `${n.subjectCode} · ` : ""}
                      {n.createdAt.slice(0, 10)} · {n.authorName} (
                      {n.authorRole})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Role-specific extra controls/timeline */}
      {extraSlot}
    </div>
  );
}
