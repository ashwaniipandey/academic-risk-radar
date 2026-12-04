import { Suspense } from "react";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodExemptionsQueue } from "@/lib/exemptions";
import { reviewExemption } from "@/app/hod/actions";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { ExemptionReviewQueue } from "@/components/exemptions/exemption-review-queue";
import { Card, CardContent } from "@/components/ui/card";

async function HodExemptionsContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodExemptionsQueue(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/exemptions")}
          title="OD & Medical Exemptions Desk"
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
      navItems={getHodNavItems("/hod/exemptions")}
      title={`OD & Medical Exemptions · ${data.department}`}
    >
      <ExemptionReviewQueue
        items={data.items}
        metrics={data.metrics}
        studentProfilePrefix="/hod/students"
        onReviewAction={reviewExemption}
      />
    </PortalShell>
  );
}

export default function HodExemptionsPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="LOADING DEPARTMENT EXEMPTION VAULT..." />}
    >
      <HodExemptionsContent />
    </Suspense>
  );
}
