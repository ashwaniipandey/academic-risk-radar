import { Suspense } from "react";
import Link from "next/link";
import { RadarLoader } from "@/components/ui/radar-loader";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/permissions";
import { getAdminNavItems } from "@/lib/admin-nav";
import { PortalShell } from "@/components/portal-shell";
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
import type { RowError } from "@/lib/import/types";

async function JobDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, job] = await Promise.all([
    requireRole("ADMIN"),
    prisma.importJob.findUnique({
      where: { id },
      include: { createdBy: { select: { name: true, email: true } } },
    }),
  ]);

  if (!job) notFound();

  const errors = Array.isArray(job.errorReport)
    ? (job.errorReport as unknown as RowError[])
    : [];

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Admin"}
      role="ADMIN"
      navItems={getAdminNavItems("/admin/import")}
      title="Import Job Detail"
    >
      <Card className="shadow-none">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle className="text-base">
              {job.type} · {job.source}
            </CardTitle>
            <CardDescription>
              Status: {job.status} · Total rows: {job.rowCount} · Errors:{" "}
              {job.errorCount} · By {job.createdBy.name}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            {errors.length > 0 && (
              <a
                href={`/api/admin/import/jobs/${job.id}/errors`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Error CSV
              </a>
            )}
            <Link
              href="/admin/import/jobs"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              All Jobs
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {errors.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No row errors were recorded for this import job.
            </p>
          ) : (
            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-24">Row</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {errors.map((err, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono text-xs">{err.row}</TableCell>
                      <TableCell className="text-sm text-destructive">
                        {err.reason}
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

export default function ImportJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING IMPORT JOB DETAILS..." showSkeletons />
      }
    >
      <JobDetailContent params={params} />
    </Suspense>
  );
}
