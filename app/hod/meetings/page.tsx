import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getStaffMeetingRequests } from "@/lib/meetings/service";
import { PortalShell } from "@/components/portal-shell";
import { MeetingRequestsInbox } from "@/components/meetings/meeting-requests-inbox";
import { respondHodMeetingRequestAction } from "@/app/hod/meetings/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function HodMeetingsContent() {
  const user = await requireRole("HOD");

  if (!user.department) {
    return (
      <PortalShell
        userName={user.name ?? "HOD"}
        role={user.role}
        navItems={getHodNavItems("/hod/meetings")}
        title="Meeting Requests"
      >
        <Card className="border-white/10 bg-[#111116]">
          <CardContent className="py-8 text-sm text-rose-300">
            {new PermissionError("HOD account has no assigned department.", 403).message}
          </CardContent>
        </Card>
      </PortalShell>
    );
  }

  const requests = await getStaffMeetingRequests(user.id, "HOD");
  const departmentRequests = requests.filter(
    (req) => req.student.department === user.department
  );
  const pendingCount = departmentRequests.filter(
    (r) => r.status === "PENDING"
  ).length;

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/meetings")}
      title={`Meeting Requests · ${user.department}`}
    >
      <div className="space-y-6">
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base text-white">
                  Department Meeting Inbox
                </CardTitle>
                <CardDescription className="text-white/55">
                  Review and schedule student meeting requests routed to you as {user.department} HOD.
                </CardDescription>
              </div>
              <span className="rounded-full border border-[#ECF59B]/35 bg-[#ECF59B]/10 px-3 py-1 font-mono text-xs font-medium text-[#ECF59B]">
                {pendingCount} pending
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <MeetingRequestsInbox
              requests={departmentRequests}
              portalBase="hod"
              onRespond={respondHodMeetingRequestAction}
              emptyHint={`Student requests addressed to the ${user.department} HOD will appear here.`}
            />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function HodMeetingsPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING DEPARTMENT MEETING REQUESTS..." showSkeletons />
      }
    >
      <HodMeetingsContent />
    </Suspense>
  );
}
