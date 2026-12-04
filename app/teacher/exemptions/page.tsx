import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getTeacherNavItems } from "@/lib/teacher-nav";
import { getTeacherExemptionsQueue } from "@/lib/exemptions";
import { reviewExemption } from "@/app/teacher/actions";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { ExemptionReviewQueue } from "@/components/exemptions/exemption-review-queue";

async function TeacherExemptionsContent() {
  const user = await requireRole("TEACHER");
  const data = await getTeacherExemptionsQueue(user);

  return (
    <PortalShell
      userName={user.name ?? "Teacher"}
      role={user.role}
      navItems={getTeacherNavItems("/teacher/exemptions")}
      title="OD & Medical Exemptions Desk"
    >
      <ExemptionReviewQueue
        items={data.items}
        metrics={data.metrics}
        studentProfilePrefix="/teacher/students"
        onReviewAction={reviewExemption}
      />
    </PortalShell>
  );
}

export default function TeacherExemptionsPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="LOADING FACULTY EXEMPTION QUEUE..." />}
    >
      <TeacherExemptionsContent />
    </Suspense>
  );
}
