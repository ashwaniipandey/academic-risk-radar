import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentExemptionsData } from "@/lib/exemptions";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { StudentExemptionsClient } from "@/app/student/exemptions/exemptions-client";

async function StudentExemptionsContent() {
  const user = await requireRole("STUDENT");
  const data = await getStudentExemptionsData(user.id);

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/exemptions")}
      title="Leave & OD Exemption Vault"
    >
      <StudentExemptionsClient
        items={data.items}
        subjects={data.subjects}
        metrics={data.metrics}
        attendanceComparison={data.attendanceComparison}
      />
    </PortalShell>
  );
}

export default function StudentExemptionsPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="SYNCHRONIZING LEAVE & OD VAULT..." />}
    >
      <StudentExemptionsContent />
    </Suspense>
  );
}
