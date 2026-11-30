import { Suspense } from "react";
import Link from "next/link";
import { RadarLoader } from "@/components/ui/radar-loader";
import type { RiskLevel } from "@prisma/client";
import { requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import {
  getMentorStudentsQueue,
  getMentorUnreadAlerts,
} from "@/lib/mentor/queries";
import { PortalShell } from "@/components/portal-shell";
import { MentorStudentsFilter } from "@/app/mentor/students/students-filter";
import { StudentsQueueTable } from "@/app/mentor/students/students-queue-table";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    riskLevel?: string;
    page?: string;
  }>;
}

async function MentorStudentsContent({ searchParams }: PageProps) {
  const [user, sp] = await Promise.all([requireRole("MENTOR"), searchParams]);
  const page = Math.max(1, Number(sp.page) || 1);
  const search = sp.search ?? "";
  const riskLevel = (sp.riskLevel ?? "") as RiskLevel | "";

  const [{ rows, total }, alerts] = await Promise.all([
    getMentorStudentsQueue({ mentorId: user.id, search, riskLevel, page }),
    getMentorUnreadAlerts(user.id),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  function pageHref(targetPage: number) {
    const p = new URLSearchParams();
    if (search) p.set("search", search);
    if (riskLevel) p.set("riskLevel", riskLevel);
    p.set("page", String(targetPage));
    return `/mentor/students?${p.toString()}`;
  }

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor/students")}
      title="My Students"
      alerts={alerts}
    >
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Priority Queue</CardTitle>
          <CardDescription>
            Assigned students sorted by latest risk score descending.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Suspense>
            <MentorStudentsFilter />
          </Suspense>

          {rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No assigned students match the current filters.
            </p>
          ) : (
            <StudentsQueueTable
              rows={rows.map((r) => ({
                ...r,
                lastContact: r.lastContact ? r.lastContact.toISOString() : null,
              }))}
            />
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{total} student(s)</span>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link
                    href={pageHref(page - 1)}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Previous
                  </Link>
                )}
                <span>
                  Page {page} of {totalPages}
                </span>
                {page < totalPages && (
                  <Link
                    href={pageHref(page + 1)}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Next
                  </Link>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </PortalShell>
  );
}

export default function MentorStudentsPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING MENTEE QUEUE..." showSkeletons />
      }
    >
      <MentorStudentsContent {...props} />
    </Suspense>
  );
}
