import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import { fetchMappingTemplates } from "@/app/admin/import/actions";
import { ImportWizard } from "@/app/admin/import/import-wizard";
import { DeleteSourceCard } from "@/app/admin/import/delete-source-card";

async function ImportPageContent() {
  const [user, templates] = await Promise.all([
    requireRole("ADMIN"),
    fetchMappingTemplates(),
  ]);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/import")}
      title="Data Import Centre"
    >
      <div className="space-y-6">
        <ImportWizard initialTemplates={templates} />
        <DeleteSourceCard />
      </div>
    </PortalShell>
  );
}

export default function AdminImportPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING DATA IMPORT CENTRE..." showSkeletons />
      }
    >
      <ImportPageContent />
    </Suspense>
  );
}
