import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardList,
  FileText,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getTeacherOverviewData } from "@/lib/teacher/queries";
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

async function TeacherContent() {
  const user = await requireRole("TEACHER");
  const data = await getTeacherOverviewData(user);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher")}
      title="Faculty Overview"
    >
      <div className="space-y-6">
        {/* Bento KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-white/55">
                  Assigned Classes
                </CardDescription>
                <BookOpen className="h-4 w-4 text-[#86EFAC]" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-mono text-white">
                {data.assignedSubjects.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-white/50">
              {user.department
                ? `${user.department} faculty workspace`
                : "Subject-scoped access"}
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-white/55">
                  Students in Scope
                </CardDescription>
                <Users className="h-4 w-4 text-[#ECF59B]" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-mono text-white">
                {data.totalStudentsInScope}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/teacher/students"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#ECF59B] hover:underline"
              >
                Browse directory <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-white/55">
                  High-Risk Students
                </CardDescription>
                <RiskBadge level="HIGH" />
              </div>
              <CardTitle className="text-2xl font-mono text-white">
                {data.highRiskStudentsCount}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/teacher/students?risk=HIGH"
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-300 hover:underline"
              >
                Review flagged students{" "}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription className="text-white/55">
                  Active UMC / Discipline
                </CardDescription>
                <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-mono text-white">
                {data.activeDisciplineCount}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Link
                href="/teacher/discipline"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#ECF59B] hover:underline"
              >
                Open registry <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Assigned Classes Quick Access */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-base text-white">
                Assigned Classes &amp; Subjects
              </CardTitle>
              <CardDescription className="text-white/55">
                Jump directly into attendance and internal marks entry per class.
              </CardDescription>
            </div>
            <Link
              href="/teacher/classes"
              className="rounded-lg border border-[#86EFAC]/40 bg-[#86EFAC]/10 px-3 py-1.5 text-xs font-semibold text-[#86EFAC] hover:bg-[#86EFAC]/20 transition-colors"
            >
              Manage Classes
            </Link>
          </CardHeader>
          <CardContent>
            {data.assignedSubjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0B10] px-4 py-8 text-center">
                <p className="text-sm font-medium text-white/80">
                  No subjects explicitly mapped yet
                </p>
                <p className="mt-1 text-xs text-white/50">
                  {user.department
                    ? `You can still view and update ${user.department} department classes under My Classes.`
                    : "Ask an administrator to assign subjects to your account."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.assignedSubjects.map((a) => (
                  <Link
                    key={a.assignmentId}
                    href={`/teacher/classes?subjectId=${a.subjectId}`}
                    className="group rounded-xl border border-white/10 bg-[#0B0B10] p-4 space-y-2 hover:border-[#86EFAC]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[#86EFAC]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#86EFAC]">
                        {a.code}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-white/15 text-[10px] text-white/70"
                      >
                        {a.enrolledCount}{" "}
                        {a.enrolledCount === 1 ? "student" : "students"}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-white group-hover:text-[#ECF59B] transition-colors">
                      {a.name}
                    </p>
                    <p className="text-xs text-white/50">
                      {[a.department, a.semester, a.section]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Tasks & Discipline Activity */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base text-white">
                  <ClipboardList
                    className="h-4 w-4 text-[#ECF59B]"
                    aria-hidden="true"
                  />
                  Recent Assigned Tasks
                </CardTitle>
                <CardDescription className="text-white/55">
                  {data.pendingTasksCount} pending or in-progress tasks
                </CardDescription>
              </div>
              <Link
                href="/teacher/tasks-notes"
                className="text-xs font-medium text-[#ECF59B] hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {data.recentTasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-white/50">
                  No tasks assigned yet.
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {data.recentTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/teacher/students/${t.studentId}`}
                          className="block truncate font-medium text-white hover:text-[#ECF59B]"
                        >
                          {t.title}
                        </Link>
                        <p className="text-xs text-white/55">
                          {t.studentName}
                          {t.subjectCode ? ` · ${t.subjectCode}` : ""} · Due{" "}
                          {t.dueDate.slice(0, 10)}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="shrink-0 border-white/15 text-[10px] text-white/75"
                      >
                        {t.status.replace(/_/g, " ")}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base text-white">
                  <AlertTriangle
                    className="h-4 w-4 text-amber-300"
                    aria-hidden="true"
                  />
                  Recent UMC &amp; Discipline
                </CardTitle>
                <CardDescription className="text-white/55">
                  Latest incident &amp; warning records in your scope
                </CardDescription>
              </div>
              <Link
                href="/teacher/discipline"
                className="text-xs font-medium text-[#ECF59B] hover:underline"
              >
                View registry
              </Link>
            </CardHeader>
            <CardContent>
              {data.recentDiscipline.length === 0 ? (
                <p className="py-6 text-center text-sm text-white/50">
                  No UMC or discipline records logged.
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {data.recentDiscipline.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/teacher/students/${d.studentId}`}
                          className="block truncate font-medium text-white hover:text-[#ECF59B]"
                        >
                          {d.title}
                        </Link>
                        <p className="text-xs text-white/55">
                          {d.studentName} · {d.category.replace(/_/g, " ")} ·{" "}
                          {d.incidentDate.slice(0, 10)}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="shrink-0 border-amber-500/35 bg-amber-500/10 text-[10px] text-amber-300"
                      >
                        {d.severity}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Faculty Notes */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <FileText className="h-4 w-4 text-[#C8B6FF]" aria-hidden="true" />
                Recent Faculty Notes
              </CardTitle>
              <CardDescription className="text-white/55">
                Notes authored by you across your students
              </CardDescription>
            </div>
            <Link
              href="/teacher/tasks-notes"
              className="text-xs font-medium text-[#ECF59B] hover:underline"
            >
              Open Tasks &amp; Notes
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentNotes.length === 0 ? (
              <p className="py-5 text-center text-sm text-white/50">
                No faculty notes authored yet.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.recentNotes.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className="border-white/15 text-[10px] text-white/75"
                      >
                        {n.visibility.replace(/_/g, " ")}
                      </Badge>
                      <span className="font-mono text-[10px] text-white/45">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <Link
                      href={`/teacher/students/${n.studentId}`}
                      className="block truncate text-sm font-medium text-white hover:text-[#ECF59B]"
                    >
                      {n.title}
                    </Link>
                    <p className="text-xs text-white/55">
                      {n.studentName}
                      {n.subjectCode ? ` · ${n.subjectCode}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function TeacherPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherContent />
    </Suspense>
  );
}
