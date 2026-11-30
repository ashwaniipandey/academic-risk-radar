import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { redirect } from "next/navigation";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { getImpactAnalysisData, type ImpactFilters } from "@/lib/impact/queries";
import { PortalShell } from "@/components/portal-shell";
import { ImpactDashboard } from "@/components/impact/impact-dashboard";

async function AdminImpactContent({
  searchParams,
}: {
  searchParams: Promise<{
    department?: string;
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    riskBand?: string;
  }>;
}) {
  const [rawParams, user] = await Promise.all([
    searchParams,
    requireRole("ADMIN"),
  ]);

  const filters: ImpactFilters = {
    department: rawParams.department,
    dateFrom: rawParams.dateFrom,
    dateTo: rawParams.dateTo,
    type: rawParams.type,
    riskBand:
      rawParams.riskBand === "MEDIUM" || rawParams.riskBand === "HIGH"
        ? rawParams.riskBand
        : "ALL",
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
      userName={user.name ?? "Admin"}
      role={user.role}
      navItems={getAdminNavItems("/admin/impact")}
      title={`Intervention Impact${
        data.scopeDepartment ? ` · ${data.scopeDepartment}` : " · All Departments"
      }`}
    >
      <ImpactDashboard
        analysis={data.analysis}
        filters={filters}
        basePath="/admin/impact"
        isAdmin
        departments={data.departments}
      />
    </PortalShell>
  );
}

export default function AdminImpactPage({
  searchParams,
}: {
  searchParams: Promise<{
    department?: string;
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    riskBand?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="COMPUTING MATCHED IMPACT ANALYSIS..." showSkeletons />
      }
    >
      <AdminImpactContent searchParams={searchParams} />
    </Suspense>
  );
}
