import { Suspense } from "react";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodMentorWorkload } from "@/lib/hod/queries";
import { PortalShell } from "@/components/portal-shell";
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

async function MentorsContent() {
  const user = await requireRole("HOD");

  let data;
  try {
    data = await getHodMentorWorkload(user);
  } catch (err) {
    if (err instanceof PermissionError) {
      return (
        <PortalShell
          userName={user.name ?? "HOD"}
          role={user.role}
          navItems={getHodNavItems("/hod/mentors")}
          title="Mentor Workload"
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
      navItems={getHodNavItems("/hod/mentors")}
      title={`Mentor Workload · ${data.department}`}
    >
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Department Mentors</CardTitle>
          <CardDescription>
            Sorted by High-risk students with no action in the last 14 days.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.rows.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No active mentors found in {data.department}.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mentor</TableHead>
                  <TableHead className="text-right">Assigned Students</TableHead>
                  <TableHead className="text-right">High-Risk</TableHead>
                  <TableHead className="text-right">Open Interventions</TableHead>
                  <TableHead className="text-right">
                    High-Risk (No Action 14d)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((m) => (
                  <TableRow key={m.mentorId}>
                    <TableCell>
                      <span className="block text-sm font-medium">
                        {m.mentorName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {m.mentorEmail}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {m.assignedStudents}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {m.highRiskCount}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {m.openInterventions}
                    </TableCell>
                    <TableCell className="text-right">
                      {m.unattended14DaysCount > 0 ? (
                        <Badge
                          variant="outline"
                          className="border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                        >
                          {m.unattended14DaysCount}
                        </Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">0</span>
                      )}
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

export default function HodMentorsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">
          Loading mentor workload...
        </div>
      }
    >
      <MentorsContent />
    </Suspense>
  );
}
