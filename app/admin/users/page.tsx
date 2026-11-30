import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/auth";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import {
  fetchUsers,
  fetchActiveMentors,
  fetchUnassignedStudentsCount,
  fetchSubjects,
} from "@/app/admin/users/actions";
import { UsersFilter } from "@/app/admin/users/users-filter";
import { UsersTable } from "@/app/admin/users/users-table";
import { CreateUserDialog } from "@/app/admin/users/create-user-dialog";
import { MentorMapPanel } from "@/app/admin/users/mentor-map-panel";
import type { Role } from "@prisma/client";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    role?: string;
    department?: string;
    status?: string;
    page?: string;
    tab?: string;
  }>;
}

async function UsersPageContent({ searchParams }: PageProps) {
  const [user, sp] = await Promise.all([requireRole("ADMIN"), searchParams]);
  const session = await auth();

  const page = Number(sp.page) || 1;
  const search = sp.search ?? "";
  const role = (sp.role ?? "") as Role | "";
  const status = (sp.status ?? "") as "active" | "inactive" | "";
  const tab = sp.tab ?? "users";

  const [{ users, total }, mentors, unassignedCount, subjects] = await Promise.all([
    fetchUsers({ search, role, status, page }),
    fetchActiveMentors(),
    fetchUnassignedStudentsCount(),
    fetchSubjects(),
  ]);

  const students = users.filter((u) => u.role === "STUDENT");

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/users")}
      title="Users & Mentors"
    >
      <div className="space-y-5">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle className="text-base">Users & Mentors</CardTitle>
              <CardDescription>
                Manage portal users, roles, departments, and mentor assignments.
              </CardDescription>
            </div>
            <CreateUserDialog mentors={mentors} subjects={subjects} />
          </CardHeader>
          <CardContent className="space-y-4">
            <Suspense>
              <UsersFilter />
            </Suspense>
            <UsersTable
              users={users}
              mentors={mentors}
              subjects={subjects}
              currentAdminId={session?.user?.id ?? ""}
              total={total}
              page={page}
            />
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Mentor Assignment</CardTitle>
            <CardDescription>
              Bulk-assign a mentor to selected students. Unassigned students:&nbsp;
              <strong>{unassignedCount}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MentorMapPanel
              students={users.filter((u) => u.role === "STUDENT")}
              mentors={mentors}
              unassignedCount={unassignedCount}
            />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function UsersPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING USER DIRECTORY..." showSkeletons />
      }
    >
      <UsersPageContent {...props} />
    </Suspense>
  );
}
