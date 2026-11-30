import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { PortalShell } from "@/components/portal-shell";
import { PortalSkeleton } from "@/components/portal-skeleton";
import { StudentFullProfile } from "@/components/student-360/student-full-profile";

async function AdminStudentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("ADMIN")]);
  const profile = await getStudentFullProfile(user, id);

  if (!profile) notFound();

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/users")}
      title={`Student 360° · ${profile.student.name}`}
    >
      <StudentFullProfile
        profile={profile}
        viewerRole="ADMIN"
        reportUrl={`/api/students/${profile.student.id}/report`}
        backHref="/admin/users"
        backLabel="Back to Users"
      />
    </PortalShell>
  );
}

export default function AdminStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <AdminStudentDetailContent params={params} />
    </Suspense>
  );
}
