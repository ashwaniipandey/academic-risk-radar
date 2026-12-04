import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import { getMentorUnreadAlerts } from "@/lib/mentor/queries";
import { getMentorEscalationDeskData } from "@/lib/parent-escalation";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { MentorEscalationsClient } from "@/app/mentor/escalations/escalations-client";

async function MentorEscalationsContent() {
  const user = await requireRole("MENTOR");
  const [data, alerts] = await Promise.all([
    getMentorEscalationDeskData(user.id),
    getMentorUnreadAlerts(user.id),
  ]);

  return (
    <PortalShell
      userName={user.name ?? "Mentor"}
      role={user.role}
      navItems={getMentorNavItems("/mentor/escalations")}
      title="Parent Escalations & Call Desk"
      alerts={alerts}
    >
      <MentorEscalationsClient
        mentorName={data.mentorName}
        metrics={data.metrics}
        rows={data.rows}
        callLogs={data.callLogs}
      />
    </PortalShell>
  );
}

export default function MentorEscalationsPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="LOADING PARENT ESCALATION DESK..." />}
    >
      <MentorEscalationsContent />
    </Suspense>
  );
}
