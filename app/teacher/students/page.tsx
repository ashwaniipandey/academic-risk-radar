import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, Search, UserCheck, Users } from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import {
  getTeacherStudentsList,
  lookupStudentByRegNo,
} from "@/lib/teacher/queries";
import { deriveDisplayLectureCounts } from "@/lib/attendance";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { RiskBadge } from "@/components/risk-badge";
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

async function TeacherStudentsContent({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    risk?: string;
    umcOnly?: string;
    regNo?: string;
  }>;
}) {
  const [params, user] = await Promise.all([
    searchParams,
    requireRole("TEACHER"),
  ]);

  const search = params.search ?? "";
  const risk = params.risk ?? "ALL";
  const umcOnly = params.umcOnly === "1" || params.umcOnly === "true";
  const regNoQuery = params.regNo?.trim() ?? "";

  const [students, lookupResult] = await Promise.all([
    getTeacherStudentsList(user, {
      search,
      risk,
      umcOnly,
    }),
    regNoQuery ? lookupStudentByRegNo(user, regNoQuery) : Promise.resolve(null),
  ]);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher/students")}
      title="Students Directory"
    >
      <div className="space-y-6">
        {/* Universal Reg No / Roll No Lookup */}
        <Card className="border-[#ECF59B]/25 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <UserCheck className="h-4 w-4 text-[#ECF59B]" aria-hidden="true" />
              Universal Reg No / Roll No Lookup
            </CardTitle>
            <CardDescription className="text-white/55">
              Enter any student&apos;s Registration or Roll Number to inspect their
              campus profile, mentor contact, and academic standing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              method="GET"
              className="flex flex-wrap items-end gap-3"
              aria-label="Universal Registration Number lookup"
            >
              <div className="min-w-[240px] flex-1 space-y-1.5">
                <label
                  htmlFor="universal-regno"
                  className="block text-xs font-medium text-white/70"
                >
                  Registration / Roll Number
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-white/40"
                    aria-hidden="true"
                  />
                  <input
                    id="universal-regno"
                    name="regNo"
                    defaultValue={regNoQuery}
                    placeholder="e.g. 2026CSE001 or 12204891…"
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] py-2 pr-3 pl-9 font-mono text-xs text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90"
              >
                Lookup Student
              </button>
              {regNoQuery && (
                <Link
                  href="/teacher/students"
                  className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 hover:text-white"
                >
                  Clear
                </Link>
              )}
            </form>

            {regNoQuery && !lookupResult && (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#0B0B10] px-4 py-5 text-center text-xs text-white/60">
                No active student found with Registration / Roll Number{" "}
                <span className="font-mono text-[#ECF59B]">
                  {regNoQuery}
                </span>
                .
              </div>
            )}

            {lookupResult && (
              <div className="rounded-xl border border-white/12 bg-[#0B0B10] p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-white">
                        {lookupResult.name}
                      </h3>
                      <RiskBadge level={lookupResult.riskLevel} />
                      {lookupResult.regNo && (
                        <Badge
                          variant="outline"
                          className="border-[#ECF59B]/40 bg-[#ECF59B]/10 font-mono text-[10px] text-[#ECF59B]"
                        >
                          {lookupResult.regNo}
                        </Badge>
                      )}
                      {!lookupResult.inTeacherScope && (
                        <Badge
                          variant="outline"
                          className="border-[#C4E1F9]/35 bg-[#C4E1F9]/10 text-[10px] text-[#C4E1F9]"
                        >
                          Cross-Dept Lookup
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-white/55">
                      {lookupResult.email} · {lookupResult.department ?? "Dept N/A"}
                      {lookupResult.section ? ` · Sec ${lookupResult.section}` : ""}
                      {lookupResult.batch ? ` · Batch ${lookupResult.batch}` : ""}
                      {lookupResult.currentSemester
                        ? ` · ${lookupResult.currentSemester}`
                        : ""}
                    </p>
                  </div>
                  {lookupResult.inTeacherScope && (
                    <Link
                      href={`/teacher/students/${lookupResult.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#86EFAC] px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-[#86EFAC]/90"
                    >
                      Open Full 360° Profile
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#111116] p-3">
                    <span className="block text-[10px] font-mono uppercase text-white/45">
                      Overall Attendance
                    </span>
                    <span className="mt-1 block font-mono text-sm font-semibold text-white">
                      {lookupResult.overallAttendance.totalSubjects > 0
                        ? `${lookupResult.overallAttendance.overallAttendancePct.toFixed(1)}%`
                        : "No records"}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#111116] p-3">
                    <span className="block text-[10px] font-mono uppercase text-white/45">
                      CGPA &amp; Standing
                    </span>
                    <span className="mt-1 block font-mono text-sm font-semibold text-white">
                      {lookupResult.cgpa !== null
                        ? `${lookupResult.cgpa.toFixed(2)} / 10`
                        : "N/A"}
                    </span>
                    <span className="text-[11px] text-white/50">
                      {lookupResult.activeDisciplineCount > 0
                        ? `${lookupResult.activeDisciplineCount} active UMC/discipline case(s)`
                        : "Clear standing"}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#111116] p-3">
                    <span className="block text-[10px] font-mono uppercase text-white/45">
                      Campus Residence
                    </span>
                    <span className="mt-1 block font-semibold text-white">
                      {lookupResult.residenceType === "HOSTELLER"
                        ? "Hosteller"
                        : "Day Scholar"}
                    </span>
                    <span className="text-[11px] text-white/50">
                      {lookupResult.residenceType === "HOSTELLER"
                        ? [
                            lookupResult.hostelName,
                            lookupResult.roomNumber
                              ? `Room ${lookupResult.roomNumber}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Campus Hostel"
                        : "Off-campus"}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#111116] p-3">
                    <span className="block text-[10px] font-mono uppercase text-white/45">
                      Assigned Mentor
                    </span>
                    <span className="mt-1 block font-semibold text-white">
                      {lookupResult.mentor?.name ?? "No Mentor Assigned"}
                    </span>
                    {lookupResult.mentor?.email && (
                      <span className="block truncate font-mono text-[11px] text-white/50">
                        {lookupResult.mentor.email}
                      </span>
                    )}
                  </div>
                </div>

                {lookupResult.latestSubjects.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-white/10">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead>Subject</TableHead>
                          <TableHead className="text-right">Classes</TableHead>
                          <TableHead className="text-right">Attendance</TableHead>
                          <TableHead className="text-right">Marks</TableHead>
                          <TableHead className="text-center">Grade</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lookupResult.latestSubjects.map((sub) => {
                          const counts = deriveDisplayLectureCounts({
                            lecturesHeld: sub.lecturesHeld,
                            lecturesAttended: sub.lecturesAttended,
                            attendancePct: sub.attendancePct,
                          });
                          return (
                            <TableRow key={sub.subjectId} className="border-white/10">
                              <TableCell className="text-xs">
                                <span className="font-medium text-white">
                                  {sub.subjectName}
                                </span>
                                <span className="ml-2 font-mono text-[11px] text-white/45">
                                  {sub.subjectCode} · {sub.period}
                                </span>
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-white/75">
                                {counts.lecturesAttended}/{counts.lecturesHeld}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-white">
                                {sub.attendancePct.toFixed(1)}%
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs text-white/80">
                                {sub.internalMarks.toFixed(1)}/{sub.maxMarks.toFixed(0)}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge
                                  variant="outline"
                                  className="border-white/15 font-mono text-[10px] text-white/80"
                                >
                                  {sub.grade}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              Filter Students in Scope
            </CardTitle>
            <CardDescription className="text-white/55">
              Showing students in your department or enrolled in classes you teach.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              method="GET"
              className="flex flex-wrap items-end gap-3"
              aria-label="Filter students"
            >
              <div className="min-w-[220px] flex-1 space-y-1.5">
                <label
                  htmlFor="stu-search"
                  className="block text-xs font-medium text-white/70"
                >
                  Search Name / Reg No / Section
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-white/40"
                    aria-hidden="true"
                  />
                  <input
                    id="stu-search"
                    name="search"
                    defaultValue={search}
                    placeholder="Search student, reg no, or section…"
                    className="w-full rounded-lg border border-white/15 bg-[#0B0B10] py-2 pr-3 pl-9 text-xs text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="w-40 space-y-1.5">
                <label
                  htmlFor="stu-risk"
                  className="block text-xs font-medium text-white/70"
                >
                  Risk Level
                </label>
                <select
                  id="stu-risk"
                  name="risk"
                  defaultValue={risk}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white focus:border-[#ECF59B]/60 focus:outline-none"
                >
                  <option value="ALL">All Risks</option>
                  <option value="HIGH">High Risk</option>
                  <option value="MEDIUM">Medium Risk</option>
                  <option value="LOW">Low Risk</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#0B0B10] px-3 py-2 text-xs text-white/85">
                <input
                  type="checkbox"
                  name="umcOnly"
                  value="1"
                  defaultChecked={umcOnly}
                  className="h-3.5 w-3.5 accent-[#ECF59B]"
                />
                <span>Active UMC / Discipline Only</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90"
                >
                  Apply
                </button>
                {(search || risk !== "ALL" || umcOnly) && (
                  <Link
                    href="/teacher/students"
                    className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 hover:text-white"
                  >
                    Reset
                  </Link>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Students Table */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-base text-white">
                Enrolled &amp; Department Students
              </CardTitle>
              <CardDescription className="text-white/55">
                Click any student to open their full A-to-Z 360° profile.
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className="border-white/15 font-mono text-xs text-white/75"
            >
              {students.length} {students.length === 1 ? "student" : "students"}
            </Badge>
          </CardHeader>
          <CardContent>
            {students.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0B10] px-6 py-12 text-center">
                <Users className="mx-auto mb-2 h-6 w-6 text-white/35" aria-hidden="true" />
                <p className="text-sm font-medium text-white/80">
                  No students match your current filters
                </p>
                <p className="mt-1 text-xs text-white/50">
                  Adjust the search query, risk filter, or UMC toggle above.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10">
                      <TableHead>Student</TableHead>
                      <TableHead>Reg No &amp; Section</TableHead>
                      <TableHead>Overall Attendance</TableHead>
                      <TableHead>CGPA</TableHead>
                      <TableHead>Risk</TableHead>
                      <TableHead>UMC / Cases</TableHead>
                      <TableHead>Mentor</TableHead>
                      <TableHead className="text-right">Profile</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((s) => (
                      <TableRow key={s.id} className="border-white/10">
                        <TableCell>
                          <Link
                            href={`/teacher/students/${s.id}`}
                            className="font-medium text-white hover:text-[#ECF59B]"
                          >
                            {s.name}
                          </Link>
                          <p className="text-xs text-white/50">
                            {s.department ?? "—"} ·{" "}
                            {s.residenceType === "HOSTELLER"
                              ? "Hosteller"
                              : "Day Scholar"}
                          </p>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-white/80">
                          <div>{s.regNo ?? "—"}</div>
                          <div className="text-[11px] text-white/45">
                            {[
                              s.section ? `Sec ${s.section}` : null,
                              s.currentSemester ? `Sem ${s.currentSemester}` : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {s.overallAttendance.totalSubjects > 0 ? (
                            <div>
                              <span
                                className={`font-mono text-xs font-semibold ${
                                  s.overallAttendance.band === "SAFE"
                                    ? "text-emerald-300"
                                    : s.overallAttendance.band === "WARNING"
                                      ? "text-amber-300"
                                      : "text-rose-300"
                                }`}
                              >
                                {s.overallAttendance.overallAttendancePct.toFixed(
                                  1
                                )}
                                %
                              </span>
                              {s.overallAttendance.isExact && (
                                <p className="font-mono text-[11px] text-white/45">
                                  {s.overallAttendance.totalLecturesAttended}/
                                  {s.overallAttendance.totalLecturesHeld} lec
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-white/40">No data</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-white/85">
                          {s.cgpa !== null ? s.cgpa.toFixed(2) : "—"}
                        </TableCell>
                        <TableCell>
                          <RiskBadge level={s.riskLevel} />
                        </TableCell>
                        <TableCell>
                          {s.activeDisciplineCount > 0 ? (
                            <Badge
                              variant="outline"
                              className="inline-flex items-center gap-1 border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-300"
                            >
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              {s.activeDisciplineCount} active
                              {s.activeUmcCount > 0
                                ? ` (${s.activeUmcCount} UMC)`
                                : ""}
                            </Badge>
                          ) : (
                            <span className="text-xs text-white/45">Clear</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-white/75">
                          {s.mentorName ?? "Unassigned"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Link
                            href={`/teacher/students/${s.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#ECF59B]/50 hover:text-[#ECF59B]"
                          >
                            360° View
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function TeacherStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    risk?: string;
    umcOnly?: string;
    regNo?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherStudentsContent searchParams={searchParams} />
    </Suspense>
  );
}
