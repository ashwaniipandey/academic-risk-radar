import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getTeacherDisciplineData } from "@/lib/teacher/queries";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { DisciplinePanel } from "@/app/teacher/discipline/discipline-panel";

async function TeacherDisciplineContent() {
  const user = await requireRole("TEACHER");
  const data = await getTeacherDisciplineData(user);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher/discipline")}
      title="UMC & Discipline Registry"
    >
      <DisciplinePanel records={data.records} students={data.students} />
    </PortalShell>
  );
}

export default function TeacherDisciplinePage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherDisciplineContent />
    </Suspense>
  );
}
