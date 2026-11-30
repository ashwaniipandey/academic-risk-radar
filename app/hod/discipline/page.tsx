import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodDisciplineData } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { HodDisciplinePanel } from "@/app/hod/discipline/hod-discipline-panel";
import { Card, CardContent } from "@/components/ui/card";

async function HodDisciplineContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodDisciplineData(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/discipline")}
          title="UMC & Discipline Oversight"
        >
          <Card className="border-white/10 bg-[#111116]">
            <CardContent className="py-8 text-sm text-rose-300">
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
      navItems={getHodNavItems("/hod/discipline")}
      title={`UMC & Discipline · ${data.department}`}
    >
      <HodDisciplinePanel
        department={data.department}
        records={data.records}
        students={data.students}
      />
    </PortalShell>
  );
}

export default function HodDisciplinePage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING UMC & DISCIPLINE REGISTRY..." showSkeletons />
      }
    >
      <HodDisciplineContent />
    </Suspense>
  );
}
