import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import {
  DEFAULT_RETENTION_SETTINGS,
  RETENTION_SETTINGS_KEY,
  type RetentionSettings,
} from "@/lib/admin/privacy";
import { PortalShell } from "@/components/portal-shell";
import { PrivacyPanel } from "@/app/admin/privacy/privacy-panel";

async function PrivacyContent() {
  const [user, requests, students, retentionSetting] = await Promise.all([
    requireRole("ADMIN"),
    prisma.deletionRequest.findMany({
      orderBy: { requestedAt: "desc" },
      take: 100,
      select: {
        id: true,
        studentId: true,
        requestedAt: true,
        status: true,
        note: true,
        student: { select: { name: true, email: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: "STUDENT" },
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true, email: true },
    }),
    prisma.setting.findUnique({ where: { key: RETENTION_SETTINGS_KEY } }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "PRIVACY_PANEL_VIEWED",
    entity: "DeletionRequest",
    entityId: "list",
    metadata: { requestCount: requests.length },
  });

  const initialRetention: RetentionSettings =
    retentionSetting &&
    retentionSetting.value &&
    typeof retentionSetting.value === "object"
      ? {
          ...DEFAULT_RETENTION_SETTINGS,
          ...(retentionSetting.value as Partial<RetentionSettings>),
        }
      : DEFAULT_RETENTION_SETTINGS;

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/privacy")}
      title="Privacy & Data Governance"
    >
      <PrivacyPanel
        requests={requests.map((r) => ({
          id: r.id,
          studentId: r.studentId,
          studentName: r.student.name,
          studentEmail: r.student.email,
          requestedAt: r.requestedAt.toISOString(),
          status: r.status,
          note: r.note,
        }))}
        students={students}
        initialRetention={initialRetention}
      />
    </PortalShell>
  );
}

export default function AdminPrivacyPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING PRIVACY GOVERNANCE..." showSkeletons />
      }
    >
      <PrivacyContent />
    </Suspense>
  );
}
