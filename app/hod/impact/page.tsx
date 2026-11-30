import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { redirect } from "next/navigation";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getImpactAnalysisData, type ImpactFilters } from "@/lib/impact/queries";
import { PortalShell } from "@/components/portal-shell";
import { ImpactDashboard } from "@/components/impact/impact-dashboard";
import { Card, CardContent } from "@/components/ui/card";

async function HodImpactContent({
  searchParams,
}: {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    riskBand?: string;
    department?: string;
  }>;
}) {
  const [rawParams, user] = await Promise.all([searchParams, requireRole("HOD")]);

  const filters: ImpactFilters = {
    dateFrom: rawParams.dateFrom,
    dateTo: rawParams.dateTo,
    type: rawParams.type,
    riskBand:
      rawParams.riskBand === "MEDIUM" || rawParams.riskBand === "HIGH"
        ? rawParams.riskBand
        : "ALL",
    department: rawParams.department,
  };

  let data;
  try {
    data = await getImpactAnalysisData(user, filters);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/impact")}
      title={`Intervention Impact · ${data.scopeDepartment ?? ""}`}
    >
      <ImpactDashboard
        analysis={data.analysis}
        filters={filters}
        basePath="/hod/impact"
        isAdmin={false}
        departments={[]}
      />
    </PortalShell>
  );
}

export default function HodImpactPage({
  searchParams,
}: {
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    riskBand?: string;
    department?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="COMPUTING MATCHED IMPACT ANALYSIS..." showSkeletons />
      }
    >
      <HodImpactContent searchParams={searchParams} />
    </Suspense>
  );
}
