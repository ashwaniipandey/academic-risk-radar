import { Suspense } from "react";
import Link from "next/link";
import { RadarLoader } from "@/components/ui/radar-loader";
import type { InterventionOutcome, InterventionStatus } from "@prisma/client";
import { requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import {
  getMentorInterventions,
  getMentorUnreadAlerts,
} from "@/lib/mentor/queries";
import { PortalShell } from "@/components/portal-shell";
import { InterventionsFilter } from "@/app/mentor/interventions/interventions-filter";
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

interface PageProps {
  searchParams: Promise<{
    status?: string;
    type?: string;
    outcome?: string;
  }>;
}

async function MentorInterventionsContent({ searchParams }: PageProps) {
  const [user, sp] = await Promise.all([requireRole("MENTOR"), searchParams]);
  const status = (sp.status ?? "") as InterventionStatus | "";
  const type = sp.type ?? "";
  const outcome = (sp.outcome ?? "") as InterventionOutcome | "";

  const [interventions, alerts] = await Promise.all([
    getMentorInterventions({
      mentorId: user.id,
      status,
      type,
      outcome,
    }),
    getMentorUnreadAlerts(user.id),
  ]);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor/interventions")}
      title="My Interventions"
      alerts={alerts}
    >
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Interventions</CardTitle>
          <CardDescription>
            All mentoring interventions you have logged across assigned students.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Suspense>
            <InterventionsFilter />
          </Suspense>

          {interventions.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No interventions match the current filters.
            </p>
          ) : (
            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Student</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Outcome</TableHead>
                    <TableHead>Baseline Risk</TableHead>
                    <TableHead>Tasks</TableHead>
                    <TableHead>Meeting</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {interventions.map((iv) => {
                    const done = iv.actionItems.filter((a) => a.done).length;
                    return (
                      <TableRow key={iv.id}>
                        <TableCell className="font-medium">
                          <Link
                            href={`/mentor/students/${iv.student.id}`}
                            className="hover:underline text-primary"
                          >
                            {iv.student.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-xs">
                          {iv.type.replace(/_/g, " ")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{iv.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {iv.outcome ?? "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {iv.baselineRisk}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {done}/{iv.actionItems.length}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {iv.meetingDate.toISOString().slice(0, 10)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </PortalShell>
  );
}

export default function MentorInterventionsPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING INTERVENTION QUEUE..." showSkeletons />
      }
    >
      <MentorInterventionsContent {...props} />
    </Suspense>
  );
}
