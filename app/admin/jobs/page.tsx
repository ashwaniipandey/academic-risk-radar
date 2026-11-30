import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import { RetryJobButton } from "@/app/admin/jobs/retry-job-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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

const THIRTY_SIX_HOURS_MS = 36 * 60 * 60 * 1000;

async function JobsContent({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; status?: string }>;
}) {
  const [rawParams, user] = await Promise.all([
    searchParams,
    requireRole("ADMIN"),
  ]);

  const nameFilter = rawParams.name?.trim() ?? "";
  const statusFilter = rawParams.status?.trim() ?? "";

  const [jobs, lastRiskJob] = await Promise.all([
    prisma.jobRun.findMany({
      where: {
        ...(nameFilter
          ? { name: { contains: nameFilter, mode: "insensitive" } }
          : {}),
        ...(statusFilter && statusFilter !== "ALL"
          ? { status: statusFilter }
          : {}),
      },
      orderBy: { startedAt: "desc" },
      take: 100,
    }),
    prisma.jobRun.findFirst({
      where: { name: "risk-recalculation" },
      orderBy: { startedAt: "desc" },
      select: { startedAt: true, status: true },
    }),
  ]);

  await logAudit({
    actorId: user.id,
    action: "JOB_MONITOR_VIEWED",
    entity: "JobRun",
    entityId: "list",
    metadata: { nameFilter, statusFilter, count: jobs.length },
  });

  const isStale =
    !lastRiskJob ||
    Date.now() - lastRiskJob.startedAt.getTime() > THIRTY_SIX_HOURS_MS;

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/jobs")}
      title="Job Monitor"
    >
      <div className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="text-base">Background Job Runs</CardTitle>
              <CardDescription>
                Nightly risk recalculation and manual job executions.
              </CardDescription>
            </div>
            {isStale ? (
              <Badge
                variant="outline"
                className="border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              >
                Last risk run &gt; 36h ago
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
              >
                Nightly risk job healthy
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            <form
              method="GET"
              action="/admin/jobs"
              className="flex flex-wrap items-end gap-3"
            >
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Job name</span>
                <input
                  type="text"
                  name="name"
                  defaultValue={nameFilter}
                  placeholder="e.g. risk-recalculation"
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Status</span>
                <select
                  name="status"
                  defaultValue={statusFilter || "ALL"}
                  className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="ALL">All</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="FAILED">FAILED</option>
                  <option value="SKIPPED">SKIPPED</option>
                  <option value="RUNNING">RUNNING</option>
                </select>
              </label>
              <Button type="submit" size="sm">
                Filter
              </Button>
              <Link
                href="/admin/jobs"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Reset
              </Link>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardContent className="p-0">
            {jobs.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No job runs found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Finished</TableHead>
                      <TableHead className="text-right">Processed</TableHead>
                      <TableHead className="text-right">Failed</TableHead>
                      <TableHead>Error</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs.map((j) => (
                      <TableRow key={j.id}>
                        <TableCell className="font-medium text-sm">
                          {j.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{j.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {j.startedAt.toISOString().slice(0, 19).replace("T", " ")}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {j.finishedAt
                            ? j.finishedAt.toISOString().slice(0, 19).replace("T", " ")
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {j.processed}
                        </TableCell>
                        <TableCell className="text-right text-sm">
                          {j.failed}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs">
                          {j.error ?? "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {j.status === "FAILED" &&
                            j.name.toLowerCase().includes("risk") && (
                              <RetryJobButton jobId={j.id} />
                            )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; status?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading job monitor...
        </div>
      }
    >
      <JobsContent searchParams={searchParams} />
    </Suspense>
  );
}
