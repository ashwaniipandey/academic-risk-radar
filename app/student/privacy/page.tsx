import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentViewers } from "@/lib/student/queries";
import { PortalShell } from "@/components/portal-shell";
import { RequestDeletionButton } from "@/app/student/privacy/request-deletion-button";
import { prisma } from "@/lib/prisma";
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

const ACTION_LABELS: Record<string, string> = {
  STUDENT_360_VIEWED: "Profile viewed",
  STUDENT_PROFILE_VIEW: "Full profile viewed",
  STUDENT_DATA_EXPORT: "Data exported",
  STUDENT_REPORT_DOWNLOAD: "Report PDF downloaded",
};

async function PrivacyContent() {
  const user = await requireRole("STUDENT");
  const [viewers, pendingDeletion] = await Promise.all([
    getStudentViewers(user.id),
    prisma.deletionRequest.findFirst({
      where: { studentId: user.id, status: "PENDING" },
      select: { id: true },
    }),
  ]);

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/privacy")}
      title="Privacy & My Data"
    >
      <div className="space-y-6">
        {/* Download section */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Download My Data</CardTitle>
            <CardDescription>
              Export everything we hold about your academic record — only your data,
              in a readable format. Private mentor notes are never included.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <a
              href="/api/student/export?format=json"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Download JSON
            </a>
            <a
              href="/api/student/export?format=csv"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Download CSV
            </a>
          </CardContent>
        </Card>

        {/* Request deletion */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Request Data Deletion</CardTitle>
            <CardDescription>
              Ask an administrator to anonymise your personal profile and remove notes while keeping only anonymous aggregate statistics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RequestDeletionButton hasPending={Boolean(pendingDeletion)} />
          </CardContent>
        </Card>

        {/* Who viewed my data */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Who Has Accessed My Data</CardTitle>
            <CardDescription>
              A log of staff members who have viewed your academic profile or downloaded your data.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {viewers.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">
                No access events recorded yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewers.map((v, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm font-medium">{v.actorName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{v.actorRole}</TableCell>
                      <TableCell className="text-sm">
                        {ACTION_LABELS[v.action] ?? v.action}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(v.createdAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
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

export default function StudentPrivacyPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING PRIVACY & AUDIT LOGS..." showSkeletons />
      }
    >
      <PrivacyContent />
    </Suspense>
  );
}
