import { Suspense } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { resolvePublicParentReport } from "@/lib/parent-escalation";
import { RadarLoader } from "@/components/ui/radar-loader";
import { BrandCubes } from "@/components/landing/brand-cubes";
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

function attendanceBadgeClass(status: "Safe" | "At-Risk" | "Detained"): string {
  switch (status) {
    case "Safe":
      return "border-emerald-400/40 bg-emerald-500/15 text-emerald-300";
    case "At-Risk":
      return "border-amber-400/40 bg-amber-400/15 text-amber-300";
    case "Detained":
      return "border-[#FF8C73]/45 bg-[#FF8C73]/15 text-[#FF8C73]";
  }
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "S") + (parts.length > 1 ? parts[parts.length - 1][0] : "")
  ).toUpperCase();
}

async function ParentReportContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const resolved = await resolvePublicParentReport(token);

  if (!resolved.ok) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-4 py-12 text-white">
        <Card className="w-full max-w-md border-rose-500/30 bg-[#111116]">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <CardTitle className="text-lg text-white">
              Invalid or Expired Report Link
            </CardTitle>
            <CardDescription className="text-sm text-white/70">
              Invalid or Expired Report Link. Please contact the college
              department.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-xs text-white/45">
            Guardian advisory tokens automatically expire for student data
            protection. Request a fresh link from your ward&apos;s assigned
            faculty mentor.
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data } = resolved;

  return (
    <div className="min-h-screen bg-[#09090B] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* College Official Advisory Header */}
        <Card className="border-[#ECF59B]/25 bg-[#111116]">
          <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#09090B]">
                <BrandCubes />
              </div>
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#ECF59B]">
                  Official Guardian Progress &amp; Risk Advisory
                </p>
                <h1 className="text-xl font-bold tracking-tight text-white">
                  Academic Session 2026-27
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge
                variant="outline"
                className="border-[#86EFAC]/40 bg-[#86EFAC]/10 font-mono text-[11px] text-[#86EFAC]"
              >
                <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                Verified University Record
              </Badge>
              <Badge
                variant="outline"
                className="border-white/15 bg-[#09090B] font-mono text-[10px] text-white/65"
              >
                Views: {data.tokenMeta.viewCount}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Student Identity Card */}
        <Card className="border-white/10 bg-[#111116]">
          <CardContent className="flex flex-col gap-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {data.student.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.student.avatarUrl}
                  alt={data.student.name}
                  className="h-16 w-16 rounded-2xl border border-white/15 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#ECF59B]/35 bg-[#ECF59B]/10 font-mono text-xl font-bold text-[#ECF59B]">
                  {initialsOf(data.student.name)}
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white">
                  {data.student.name}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
                  <span>
                    Reg No:{" "}
                    <strong className="font-mono text-white">
                      {data.student.regNo ?? "Pending"}
                    </strong>
                  </span>
                  <span>
                    Roll No:{" "}
                    <strong className="font-mono text-white">
                      {data.student.rollNo ?? "Pending"}
                    </strong>
                  </span>
                  <span>
                    Branch:{" "}
                    <strong className="text-[#ECF59B]">
                      {data.student.department ?? "CSE"}
                    </strong>
                  </span>
                  <span>
                    Semester:{" "}
                    <strong className="text-white">
                      {data.student.currentSemester ?? "Current"}
                    </strong>
                  </span>
                  {data.student.section && (
                    <span>
                      Section:{" "}
                      <strong className="text-white">
                        {data.student.section}
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-right text-xs">
              <p className="text-white/45">Report Valid Until</p>
              <p className="font-mono font-semibold text-white/85">
                {new Date(data.tokenMeta.expiresAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Key Academic Vital Badges */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Overall Attendance
              </CardDescription>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-mono text-3xl text-white">
                  {data.overallAttendancePct.toFixed(1)}%
                </CardTitle>
                <Badge
                  variant="outline"
                  className={`font-mono text-xs ${attendanceBadgeClass(
                    data.attendanceStatus
                  )}`}
                >
                  {data.attendanceStatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="font-mono text-xs text-white/50">
              {data.totalClassesAttended} / {data.totalClassesHeld} classes
              attended
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Active Backlogs
              </CardDescription>
              <div className="flex items-center justify-between gap-2">
                <CardTitle
                  className={`font-mono text-3xl ${
                    data.activeBacklogsCount > 0
                      ? "text-[#FF8C73]"
                      : "text-[#86EFAC]"
                  }`}
                >
                  {data.activeBacklogsCount}
                </CardTitle>
                <Badge
                  variant="outline"
                  className={
                    data.activeBacklogsCount > 0
                      ? "border-[#FF8C73]/40 bg-[#FF8C73]/15 font-mono text-xs text-[#FF8C73]"
                      : "border-emerald-400/40 bg-emerald-500/15 font-mono text-xs text-emerald-300"
                  }
                >
                  {data.activeBacklogsCount > 0 ? "Action Needed" : "Clear"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-white/55">
              {data.activeBacklogsCount > 0
                ? "Immediate remedial study & faculty review recommended."
                : "No failing grades or active term backlogs."}
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                UMC / Disciplinary Flags
              </CardDescription>
              <div className="flex items-center justify-between gap-2">
                <CardTitle
                  className={`font-mono text-3xl ${
                    data.activeUmcCases.length > 0
                      ? "text-[#FDE68A]"
                      : "text-[#86EFAC]"
                  }`}
                >
                  {data.activeUmcCases.length}
                </CardTitle>
                <Badge
                  variant="outline"
                  className={
                    data.activeUmcCases.length > 0
                      ? "border-amber-400/40 bg-amber-400/15 font-mono text-xs text-amber-300"
                      : "border-emerald-400/40 bg-emerald-500/15 font-mono text-xs text-emerald-300"
                  }
                >
                  {data.activeUmcCases.length > 0 ? "Active Flag" : "Good Standing"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-xs text-white/55">
              {data.activeUmcCases.length > 0
                ? data.activeUmcCases.map((u) => u.title).join(" · ")
                : "No active UMC or disciplinary proceedings."}
            </CardContent>
          </Card>
        </div>

        {/* Active UMC Banner if present */}
        {data.activeUmcCases.length > 0 && (
          <Card className="border-[#FF8C73]/35 bg-[#FF8C73]/10">
            <CardContent className="flex items-start gap-3 py-4 text-xs text-[#FFD6EE]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8C73]" />
              <div className="space-y-1">
                <p className="font-semibold text-white">
                  Active Disciplinary / UMC Advisory Notice
                </p>
                {data.activeUmcCases.map((c) => (
                  <p key={c.id} className="text-white/80">
                    • {c.title} ({c.severity} · {c.status})
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Subject Breakdown Table */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <BookOpen className="h-4 w-4 text-[#ECF59B]" />
              Subject-Wise Attendance &amp; Academic Standing
            </CardTitle>
            <CardDescription className="text-white/55">
              Minimum 75% subject &amp; overall attendance is required to avoid
              examination detention.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {data.subjects.length === 0 ? (
              <div className="py-10 text-center text-xs text-white/50">
                No subject records synchronized for the current session yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-[11px] text-white/55">
                      Subject
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Classes Held
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Attended
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Attendance %
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Grade / Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.subjects.map((sub) => (
                    <TableRow
                      key={sub.code}
                      className="border-white/10 hover:bg-white/[0.02]"
                    >
                      <TableCell>
                        <div className="font-medium text-white">{sub.name}</div>
                        <div className="font-mono text-[11px] text-white/45">
                          {sub.code}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white/80">
                        {sub.held}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white/80">
                        {sub.attended}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-white">
                        {sub.attendancePct.toFixed(1)}%
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="border-white/20 bg-[#09090B] font-mono text-[10px] text-white"
                          >
                            Grade {sub.grade}
                          </Badge>
                          <span
                            className={`text-[11px] font-medium ${
                              sub.attendancePct < 65
                                ? "text-[#FF8C73]"
                                : sub.attendancePct < 75
                                  ? "text-amber-300"
                                  : "text-[#86EFAC]"
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Assigned Faculty Mentor Contact Box */}
        <Card className="border-[#C8B6FF]/25 bg-[#111116]">
          <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C8B6FF]/35 bg-[#C8B6FF]/10 text-[#C8B6FF]">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-white/50">
                  Assigned Faculty Mentor
                </p>
                {data.mentor ? (
                  <>
                    <p className="text-base font-semibold text-white">
                      {data.mentor.name}
                    </p>
                    <p className="text-xs text-white/65">
                      {data.mentor.email} ·{" "}
                      {data.mentor.department ?? "Academic Advisory"}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-white/70">
                    Department Advisory Office ({data.student.department ?? "CSE"})
                  </p>
                )}
              </div>
            </div>

            {data.mentor?.email ? (
              <a
                href={`mailto:${data.mentor.email}?subject=${encodeURIComponent(
                  `Guardian Inquiry: ${data.student.name} (${
                    data.student.regNo ?? "Student"
                  })`
                )}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ECF59B] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#ECF59B]/90"
              >
                <Mail className="h-4 w-4" />
                Contact Mentor
              </a>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Contact Department Office
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function PublicParentReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={<RadarLoader label="VERIFYING GUARDIAN REPORT TOKEN..." />}
    >
      <ParentReportContent params={params} />
    </Suspense>
  );
}
