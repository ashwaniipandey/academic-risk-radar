import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentMeetings } from "@/lib/student/queries";
import { PortalShell } from "@/components/portal-shell";
import { RequestMeetingForm } from "@/app/student/meetings/request-meeting-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const TYPE_LABELS: Record<string, string> = {
  ATTENDANCE_COUNSELLING: "Attendance Counselling",
  MARKS_IMPROVEMENT: "Marks Improvement",
  TUTORING: "Tutoring",
  PERSONAL_ISSUE: "Personal Issue",
  OTHER: "General",
};

async function MeetingsContent() {
  const user = await requireRole("STUDENT");
  const meetings = await getStudentMeetings(user.id);

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/meetings")}
      title="My Meetings"
    >
      <div className="space-y-6">
        {/* Upcoming meetings */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Upcoming Meetings</CardTitle>
            <CardDescription>
              Scheduled sessions with your mentor. Only notes your mentor has shared with you are shown.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {meetings.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground text-center">
                No upcoming meetings scheduled. Use the form below to request one!
              </p>
            ) : (
              <ul className="space-y-3">
                {meetings.map((m) => (
                  <li key={m.id} className="rounded-md border border-border p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-sm font-medium">
                          {TYPE_LABELS[m.type] ?? m.type.replace(/_/g, " ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          with {m.mentorName} ·{" "}
                          {new Date(m.meetingDate).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {m.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    {m.sharedNotes && (
                      <p className="text-xs text-muted-foreground border-l-2 border-primary pl-3">
                        {m.sharedNotes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Request a meeting */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Request a Meeting</CardTitle>
            <CardDescription>
              Send your mentor a message to schedule a session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RequestMeetingForm />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function StudentMeetingsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Loading meetings…</div>
      }
    >
      <MeetingsContent />
    </Suspense>
  );
}
