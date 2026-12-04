import { Suspense } from "react";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodCondonationDeskData } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { HodCondonationTable } from "@/app/hod/condonation/condonation-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function HodCondonationContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodCondonationDeskData(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/condonation")}
          title="Condonation Desk"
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
      navItems={getHodNavItems("/hod/condonation")}
      title={`Condonation Desk · ${data.department}`}
    >
      <div className="space-y-6">
        {/* Overview Metrics Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Total Defaulters (&lt;75%)
              </CardDescription>
              <CardTitle className="font-mono text-2xl text-white">
                {data.metrics.totalDefaulters}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Pending Condonation (65%–74.9%)
              </CardDescription>
              <CardTitle className="font-mono text-2xl text-[#ECF59B]">
                {data.metrics.pendingRequests}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Detained (&lt;65% / UMC)
              </CardDescription>
              <CardTitle className="font-mono text-2xl text-[#FF8C73]">
                {data.metrics.detainedCount}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardDescription className="text-white/55">
                Approved Condonations
              </CardDescription>
              <CardTitle className="font-mono text-2xl text-emerald-300">
                {data.metrics.approvedCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Review Table */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              End-Term Exam Eligibility &amp; Condonation Review
            </CardTitle>
            <CardDescription className="text-white/55">
              Review department attendance defaulters (65%–74.9%) and UMC holds
              before issuing official exam hall tickets.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HodCondonationTable rows={data.rows} />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function HodCondonationPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="LOADING HOD CONDONATION DESK..." />}
    >
      <HodCondonationContent />
    </Suspense>
  );
}
