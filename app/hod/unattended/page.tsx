import { Suspense } from "react";
import Link from "next/link";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodUnattendedCases } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
import { SendReminderButton } from "@/app/hod/unattended/send-reminder-button";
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

async function UnattendedContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodUnattendedCases(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/unattended")}
          title="Unattended Cases"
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
      navItems={getHodNavItems("/hod/unattended")}
      title={`Unattended High-Risk Cases · ${data.department}`}
    >
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            High-Risk Students Without Action (14+ Days)
          </CardTitle>
          <CardDescription>
            Students in {data.department} rated High Risk with no intervention created in the last 14 days.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.cases.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              All High-risk students in {data.department} have had an intervention within the last 14 days.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Mentor</TableHead>
                  <TableHead>Days Since Last Action</TableHead>
                  <TableHead>Top Risk Reason</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.cases.map((c) => (
                  <TableRow key={c.studentId}>
                    <TableCell>
                      <span className="block text-sm font-medium">
                        {c.studentName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Score: {Math.round(c.riskScore)}/100
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.mentorName ?? (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                      >
                        {c.daysSinceLastAction !== null
                          ? `${c.daysSinceLastAction} days`
                          : "Never"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs">
                      {c.topReason}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                        <Link
                          href={`/hod/students/${c.studentId}`}
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          View summary
                        </Link>
                        <SendReminderButton
                          studentId={c.studentId}
                          disabled={!c.mentorId}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}

export default function HodUnattendedPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading unattended cases...
        </div>
      }
    >
      <UnattendedContent />
    </Suspense>
  );
}
