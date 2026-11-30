import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { buildAuditWhere, type AuditLogFilters } from "@/lib/admin/audit-query";
import { PortalShell } from "@/components/portal-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

const PAGE_SIZE = 50;

async function AuditContent({
  searchParams,
}: {
  searchParams: Promise<AuditLogFilters & { page?: string }>;
}) {
  const [rawParams, user] = await Promise.all([
    searchParams,
    requireRole("ADMIN"),
  ]);

  const page = Math.max(1, Number(rawParams.page) || 1);
  const filters: AuditLogFilters = {
    actor: rawParams.actor ?? "",
    action: rawParams.action ?? "",
    entity: rawParams.entity ?? "",
    dateFrom: rawParams.dateFrom ?? "",
    dateTo: rawParams.dateTo ?? "",
  };

  const where = buildAuditWhere(filters);

  const [rows, totalCount] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        actor: { select: { name: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "AUDIT_LOG_VIEWED",
    entity: "AuditLog",
    entityId: "list",
    metadata: { page, totalCount },
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const exportQuery = new URLSearchParams();
  if (filters.actor) exportQuery.set("actor", filters.actor);
  if (filters.action) exportQuery.set("action", filters.action);
  if (filters.entity) exportQuery.set("entity", filters.entity);
  if (filters.dateFrom) exportQuery.set("dateFrom", filters.dateFrom);
  if (filters.dateTo) exportQuery.set("dateTo", filters.dateTo);

  function pageHref(p: number): string {
    const q = new URLSearchParams(exportQuery);
    q.set("page", String(p));
    return `/admin/audit?${q.toString()}`;
  }

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/audit")}
      title="Audit Log"
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">Immutable Audit Trail</CardTitle>
              <CardDescription>
                Read-only record of logins, student views, settings updates, and data exports.
              </CardDescription>
            </div>
            <a
              href={`/api/admin/audit/export?${exportQuery.toString()}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Export CSV (max 10,000)
            </a>
          </CardHeader>
          <CardContent>
            <form
              method="GET"
              action="/admin/audit"
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end"
            >
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Actor</span>
                <input
                  type="text"
                  name="actor"
                  defaultValue={filters.actor}
                  placeholder="Name or email"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Action</span>
                <input
                  type="text"
                  name="action"
                  defaultValue={filters.action}
                  placeholder="e.g. LOGIN"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Entity</span>
                <input
                  type="text"
                  name="entity"
                  defaultValue={filters.entity}
                  placeholder="e.g. User, Setting"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">From</span>
                <input
                  type="date"
                  name="dateFrom"
                  defaultValue={filters.dateFrom}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">To</span>
                <input
                  type="date"
                  name="dateTo"
                  defaultValue={filters.dateTo}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <div className="flex gap-2">
                <Button type="submit" size="sm">
                  Filter
                </Button>
                <Link
                  href="/admin/audit"
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  Reset
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="p-0">
            {rows.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No audit log entries match the selected filters.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Actor</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Metadata</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {r.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="block font-medium">{r.actor.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {r.actor.role} · {r.actor.email}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[11px]">
                            {r.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium">{r.entity}</span>{" "}
                          <span className="text-muted-foreground">({r.entityId})</span>
                        </TableCell>
                        <TableCell className="text-xs max-w-xs">
                          <details>
                            <summary className="cursor-pointer text-primary underline">
                              View JSON
                            </summary>
                            <pre className="mt-2 rounded bg-muted p-2 text-[11px] overflow-x-auto">
                              {JSON.stringify(r.metadata, null, 2)}
                            </pre>
                          </details>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing page {page} of {totalPages} ({totalCount} total rows)
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={pageHref(page - 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={pageHref(page + 1)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next
              </Link>
            )}
          </div>
        </div>
      </div>
    </PortalShell>
  );
}

export default function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditLogFilters & { page?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING IMMUTABLE AUDIT LOG..." showSkeletons />
      }
    >
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
