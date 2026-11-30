import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import { getMentorUnreadAlerts } from "@/lib/mentor/queries";
import { getStaffMeetingRequests } from "@/lib/meetings/service";
import { PortalShell } from "@/components/portal-shell";
import { MeetingRequestsInbox } from "@/components/meetings/meeting-requests-inbox";
import { respondMentorMeetingRequestAction } from "@/app/mentor/meetings/actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function MentorMeetingsContent() {
  const user = await requireRole("MENTOR");

  const [requests, unreadAlerts] = await Promise.all([
    getStaffMeetingRequests(user.id, "MENTOR"),
    getMentorUnreadAlerts(user.id),
  ]);

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor/meetings")}
      title="Meeting Requests"
      alerts={unreadAlerts}
    >
      <div className="space-y-6">
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base text-white">
                  Student Meeting Inbox
                </CardTitle>
                <CardDescription className="text-white/55">
                  Review meeting requests from your assigned mentees, confirm slots, or reschedule.
                </CardDescription>
              </div>
              <span className="rounded-full border border-[#ECF59B]/35 bg-[#ECF59B]/10 px-3 py-1 font-mono text-xs font-medium text-[#ECF59B]">
                {pendingCount} pending
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <MeetingRequestsInbox
              requests={requests}
              portalBase="mentor"
              onRespond={respondMentorMeetingRequestAction}
              emptyHint="Requests sent by your mentees will appear here for scheduling."
            />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function MentorMeetingsPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING MEETING REQUESTS..." showSkeletons />
      }
    >
      <MentorMeetingsContent />
    </Suspense>
  );
}
