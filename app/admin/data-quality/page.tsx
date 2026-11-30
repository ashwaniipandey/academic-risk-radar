import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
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

function isPeriodOlderThan45Days(period: string, cutoffDate: Date): boolean {
  const match = period.match(/^(\d{4})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  // End of that month
  const periodEnd = new Date(year, month, 0, 23, 59, 59);
  return periodEnd.getTime() < cutoffDate.getTime();
}

async function DataQualityContent() {
  const user = await requireRole("ADMIN");
  const cutoff45d = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);

  const [students, subjects] = await Promise.all([
    prisma.user.findMany({
      where: { role: "STUDENT", active: true },
      select: {
        id: true,
        email: true,
        department: true,
        mentorId: true,
        academicRecords: {
          orderBy: { period: "desc" },
          select: {
            period: true,
            attendancePct: true,
            internalMarks: true,
            assignmentsTotal: true,
          },
        },
      },
    }),
    prisma.subject.findMany({
      select: {
        id: true,
        department: true,
        _count: { select: { enrollments: true } },
      },
    }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "DATA_QUALITY_VIEWED",
    entity: "System",
    entityId: "data-quality",
    metadata: { studentCount: students.length, subjectCount: subjects.length },
  });

  const deptSet = new Set<string>();
  for (const s of students) deptSet.add(s.department ?? "Unassigned");
  for (const sub of subjects) deptSet.add(sub.department);

  const rows = [...deptSet].sort().map((dept) => {
    const deptStudents = students.filter(
      (s) => (s.department ?? "Unassigned") === dept
    );
    const deptSubjects = subjects.filter((sub) => sub.department === dept);

    const noMentor = deptStudents.filter((s) => !s.mentorId).length;
    const noRecentRecord = deptStudents.filter((s) => {
      if (s.academicRecords.length === 0) return true;
      return isPeriodOlderThan45Days(s.academicRecords[0].period, cutoff45d);
    }).length;

    let missingFieldRecords = 0;
    for (const s of deptStudents) {
      for (const r of s.academicRecords) {
        if (!r.period || r.assignmentsTotal === 0) {
          missingFieldRecords += 1;
        }
      }
    }

    // Duplicate-looking emails: same local part before '@'
    const localCounts = new Map<string, number>();
    for (const s of deptStudents) {
      const local = s.email.split("@")[0]?.toLowerCase() ?? s.email;
      localCounts.set(local, (localCounts.get(local) ?? 0) + 1);
    }
    let duplicateEmails = 0;
    for (const count of localCounts.values()) {
      if (count > 1) duplicateEmails += count;
    }

    const subjectsNoEnrollments = deptSubjects.filter(
      (sub) => sub._count.enrollments === 0
    ).length;

    const totalChecks =
      deptStudents.length * 2 + deptSubjects.length || 1;
    const issues = noMentor + noRecentRecord + subjectsNoEnrollments;
    const completenessPct = Math.max(
      0,
      Math.round(((totalChecks - issues) / totalChecks) * 100)
    );

    return {
      dept,
      totalStudents: deptStudents.length,
      noMentor,
      noRecentRecord,
      missingFieldRecords,
      duplicateEmails,
      subjectsNoEnrollments,
      completenessPct,
    };
  });

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/data-quality")}
      title="Data Quality"
    >
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            Department Data Completeness
          </CardTitle>
          <CardDescription>
            Identifies missing mentor mappings, stale records (&gt;45 days), incomplete records, duplicate-looking emails, and unused subjects.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No departments or student data imported yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Completeness</TableHead>
                    <TableHead className="text-right">No Mentor</TableHead>
                    <TableHead className="text-right">No Record (45d)</TableHead>
                    <TableHead className="text-right">Missing Fields</TableHead>
                    <TableHead className="text-right">Duplicate Emails</TableHead>
                    <TableHead className="text-right">Unused Subjects</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.dept}>
                      <TableCell className="font-medium text-sm">
                        {r.dept} ({r.totalStudents})
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant="outline"
                          className={
                            r.completenessPct >= 85
                              ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                              : "border-amber-400/30 bg-amber-400/15 text-amber-300"
                          }
                        >
                          {r.completenessPct}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <Link
                          href={`/admin/users?department=${encodeURIComponent(r.dept)}`}
                          className="underline text-primary"
                        >
                          {r.noMentor}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <Link href="/admin/import" className="underline text-primary">
                          {r.noRecentRecord}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <Link href="/admin/import" className="underline text-primary">
                          {r.missingFieldRecords}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <Link
                          href={`/admin/users?department=${encodeURIComponent(r.dept)}`}
                          className="underline text-primary"
                        >
                          {r.duplicateEmails}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right text-sm">
                        <Link href="/admin/import" className="underline text-primary">
                          {r.subjectsNoEnrollments}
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
    </PortalShell>
  );
}

export default function AdminDataQualityPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="CHECKING DATA QUALITY SIGNALS..." showSkeletons />
      }
    >
      <DataQualityContent />
    </Suspense>
  );
}
