import { Suspense } from "react";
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
        <div className="p-6 text-sm text-muted-foreground">
          Loading data import centre...
        </div>
      }
    >
      <ImportPageContent />
    </Suspense>
  );
}
