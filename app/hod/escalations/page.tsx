import { Suspense } from "react";
import Link from "next/link";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodEscalations } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { EscalationStatusForm } from "@/app/hod/escalations/escalation-actions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STATUS_FILTERS = ["ALL", "PENDING", "ACKNOWLEDGED", "RESOLVED"] as const;

const STATUS_BADGE: Record<string, string> = {
  PENDING:
    "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300",
  ACKNOWLEDGED:
    "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  RESOLVED:
    "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
};

async function EscalationsContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ status }, user] = await Promise.all([
    searchParams,
    requireRole("HOD"),
  ]);

  const activeStatus =
    status && STATUS_FILTERS.includes(status as (typeof STATUS_FILTERS)[number])
      ? status
      : "ALL";

  let data;
  try {
    data = await getHodEscalations(
      user,
      activeStatus === "ALL" ? undefined : activeStatus
    );
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/escalations")}
          title="Escalations Inbox"
        >
          <Card>
            <CardContent className="py-8 text-sm text-red-600 dark:text-red-400">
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
      navItems={getHodNavItems("/hod/escalations")}
      title={`Escalations Inbox · ${data.department}`}
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 flex-wrap">
          {STATUS_FILTERS.map((f) => (
            <Link
              key={f}
              href={f === "ALL" ? "/hod/escalations" : `/hod/escalations?status=${f}`}
              className={buttonVariants({
                variant: activeStatus === f ? "default" : "outline",
                size: "sm",
              })}
            >
              {f}
            </Link>
          ))}
        </div>

        {data.escalations.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No escalations found for this filter in {data.department}.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {data.escalations.map((esc) => (
              <Card key={esc.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <CardTitle className="text-base">
                        <Link
                          href={`/hod/students/${esc.intervention.student.id}`}
                          className="hover:underline text-primary"
                        >
                          {esc.intervention.student.name}
                        </Link>
                      </CardTitle>
                      <CardDescription>
                        Escalated by {esc.from.name} on{" "}
                        {esc.createdAt.toLocaleDateString()} · Intervention:{" "}
                        {esc.intervention.type.replace(/_/g, " ")}
                      </CardDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className={STATUS_BADGE[esc.status] ?? ""}
                    >
                      {esc.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-sm space-y-1">
                    <p>
                      <span className="font-medium text-xs uppercase text-muted-foreground">
                        Mentor Private Notes:{" "}
                      </span>
                      {esc.intervention.notes}
                    </p>
                    {esc.intervention.sharedNotes && (
                      <p>
                        <span className="font-medium text-xs uppercase text-muted-foreground">
                          Shared Notes:{" "}
                        </span>
                        {esc.intervention.sharedNotes}
                      </p>
                    )}
                  </div>

                  <EscalationStatusForm
                    escalationId={esc.id}
                    currentStatus={esc.status}
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}

export default function HodEscalationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading escalations...
        </div>
      }
    >
      <EscalationsContent searchParams={searchParams} />
    </Suspense>
  );
}
