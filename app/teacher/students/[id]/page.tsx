import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { StudentFullProfile } from "@/components/student-360/student-full-profile";
import { TeacherStudentActions } from "@/app/teacher/students/[id]/teacher-student-actions";

async function TeacherStudentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("TEACHER")]);

  let profile;
  try {
    profile = await getStudentFullProfile(user, id);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  if (!profile) notFound();

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Teacher"}
      role="TEACHER"
      navItems={getTeacherNavItems("/teacher/students")}
      title={`Student Profile · ${profile.student.name}`}
    >
      <StudentFullProfile
        profile={profile}
        viewerRole="TEACHER"
        reportUrl={`/api/students/${profile.student.id}/report`}
        backHref="/teacher/students"
        backLabel="Back to Students"
        extraSlot={
          <TeacherStudentActions
            studentId={profile.student.id}
            studentName={profile.student.name}
            mentor={profile.student.mentor}
            subjects={profile.enrollments.map((e) => ({
              subjectId: e.subjectId,
              subjectCode: e.subjectCode,
              subjectName: e.subjectName,
            }))}
          />
        }
      />
    </PortalShell>
  );
}

export default function TeacherStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <TeacherStudentDetailContent params={params} />
    </Suspense>
  );
}
