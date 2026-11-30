import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getTeacherTasksAndNotesData } from "@/lib/teacher/queries";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { TasksNotesPanel } from "@/app/teacher/tasks-notes/tasks-notes-panel";

async function TeacherTasksNotesContent() {
  const user = await requireRole("TEACHER");
  const data = await getTeacherTasksAndNotesData(user);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher/tasks-notes")}
      title="Tasks & Faculty Notes"
    >
      <TasksNotesPanel
        tasks={data.tasks}
        notes={data.notes}
        students={data.students}
        subjects={data.subjects}
      />
    </PortalShell>
  );
}

export default function TeacherTasksNotesPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherTasksNotesContent />
    </Suspense>
  );
}
