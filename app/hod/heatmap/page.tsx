import { Suspense } from "react";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodHeatmapData } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { HeatmapGrid } from "@/app/hod/heatmap/heatmap-grid";
import { Card, CardContent } from "@/components/ui/card";

async function HeatmapContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodHeatmapData(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/heatmap")}
          title="Attendance Heatmap"
        >
          <Card>
            <CardContent className="py-8 text-sm text-red-600 dark:text-red-400">
              {err.message}
            </CardContent>
          </Card>
        </PortalShell>
      );
    }
    throw err;
  }

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/heatmap")}
      title={`Attendance Heatmap · ${data.department}`}
    >
      <HeatmapGrid
        heatmap={data.heatmap}
        attendanceLimit={data.attendanceLimit}
      />
    </PortalShell>
  );
}

export default function HodHeatmapPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading attendance heatmap...
        </div>
      }
    >
      <HeatmapContent />
    </Suspense>
  );
}
