import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import {
  getOrCreateNotificationSettings,
  getOrCreateNotificationTemplates,
} from "@/lib/email";
import { PortalShell } from "@/components/portal-shell";
import { NotificationsPanel } from "@/app/admin/notifications/notifications-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

async function NotificationsContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [rawParams, user] = await Promise.all([
    searchParams,
    requireRole("ADMIN"),
  ]);

  const statusFilter =
    rawParams.status === "SENT" || rawParams.status === "FAILED"
      ? rawParams.status
      : "ALL";

  const [settings, templates, logs] = await Promise.all([
    getOrCreateNotificationSettings(),
    getOrCreateNotificationTemplates(),
    prisma.emailLog.findMany({
      where: statusFilter !== "ALL" ? { status: statusFilter } : {},
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        template: true,
        status: true,
        error: true,
        createdAt: true,
        toUser: { select: { name: true, email: true } },
      },
    }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "NOTIFICATIONS_VIEWED",
    entity: "NotificationTemplate",
    entityId: "list",
    metadata: { statusFilter },
  });

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/notifications")}
      title="Notifications & Email Templates"
    >
      <div className="space-y-6">
        <NotificationsPanel
          initialSettings={settings}
          initialTemplates={templates}
        />

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">Email Delivery Log</CardTitle>
              <CardDescription>
                Last 50 email delivery attempts (bodies are never stored or logged).
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {(["ALL", "SENT", "FAILED"] as const).map((s) => (
                <Link
                  key={s}
                  href={
                    s === "ALL"
                      ? "/admin/notifications"
                      : `/admin/notifications?status=${s}`
                  }
                  className={buttonVariants({
                    variant: statusFilter === s ? "default" : "outline",
                    size: "sm",
                  })}
                >
                  {s}
                </Link>
              ))}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {logs.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No email logs recorded yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recipient</TableHead>
                    <TableHead>Template</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Error</TableHead>
                    <TableHead>Sent At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-sm">
                        {l.toUser ? `${l.toUser.name} (${l.toUser.email})` : "—"}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {l.template}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            l.status === "SENT"
                              ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                              : "border-rose-400/30 bg-rose-500/15 text-rose-300"
                          }
                        >
                          {l.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-xs">
                        {l.error ?? "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {l.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING NOTIFICATION SETTINGS..." showSkeletons />
      }
    >
      <NotificationsContent searchParams={searchParams} />
    </Suspense>
  );
}
