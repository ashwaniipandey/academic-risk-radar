import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getTeacherClassesData } from "@/lib/teacher/queries";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { ClassesBoard } from "@/app/teacher/classes/classes-board";

async function TeacherClassesContent({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  const [{ subjectId }, user] = await Promise.all([
    searchParams,
    requireRole("TEACHER"),
  ]);

  const data = await getTeacherClassesData(user);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher/classes")}
      title="My Classes"
    >
      <ClassesBoard
        assignedClasses={data.assignedClasses}
        departmentClasses={data.departmentClasses}
        initialSubjectId={subjectId}
      />
    </PortalShell>
  );
}

export default function TeacherClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ subjectId?: string }>;
}) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherClassesContent searchParams={searchParams} />
    </Suspense>
  );
}
