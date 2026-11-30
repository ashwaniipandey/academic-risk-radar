import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import { CalendarManager } from "@/app/admin/calendar/calendar-manager";

async function CalendarContent() {
  const [user, rows] = await Promise.all([
    requireRole("ADMIN"),
    prisma.academicCalendar.findMany({
      orderBy: { startDate: "asc" },
    }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "CALENDAR_VIEWED",
    entity: "AcademicCalendar",
    entityId: "list",
    metadata: { count: rows.length },
  });

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/calendar")}
      title="Academic Calendar"
    >
      <CalendarManager
        windows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          startDate: r.startDate.toISOString().slice(0, 10),
          endDate: r.endDate.toISOString().slice(0, 10),
        }))}
      />
    </PortalShell>
  );
}

export default function AdminCalendarPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING ACADEMIC CALENDAR..." showSkeletons />
      }
    >
      <CalendarContent />
    </Suspense>
  );
}
