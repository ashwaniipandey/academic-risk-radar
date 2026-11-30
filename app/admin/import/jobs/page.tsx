import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
import { buttonVariants } from "@/components/ui/button";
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

async function JobsListContent() {
  const [user, jobs] = await Promise.all([
    requireRole("ADMIN"),
    prisma.importJob.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { createdBy: { select: { name: true, email: true } } },
    }),
  ]);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/import")}
      title="Import Job History"
    >
      <Card className="shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="text-base">Import Jobs</CardTitle>
            <CardDescription>
              History of CSV and XLSX imports with row and error counts.
            </CardDescription>
          </div>
          <Link
            href="/admin/import"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Back to Import Wizard
          </Link>
        </CardHeader>
        <CardContent>
          {jobs.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No import jobs have been run yet.
            </p>
          ) : (
            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Type</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total Rows</TableHead>
                    <TableHead>Errors</TableHead>
                    <TableHead>Imported By</TableHead>
                    <TableHead>When</TableHead>
                    <TableHead className="w-20" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell className="font-medium">{job.type}</TableCell>
                      <TableCell className="font-mono text-xs">{job.source}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            job.status === "COMPLETED"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                          }
                        >
                          {job.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{job.rowCount}</TableCell>
                      <TableCell className={job.errorCount > 0 ? "text-destructive font-medium" : ""}>
                        {job.errorCount}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {job.createdBy.name}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {job.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/admin/import/jobs/${job.id}`}
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          Details
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}

export default function ImportJobsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading import jobs...
        </div>
      }
    >
      <JobsListContent />
    </Suspense>
  );
}
