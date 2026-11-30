import { Suspense } from "react";
import { Calendar, Clock, MapPin, MessageSquare } from "lucide-react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentMeetings } from "@/lib/student/queries";
import { prisma } from "@/lib/prisma";
import { MEETING_STATUS_STYLES } from "@/lib/meetings/constants";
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

function formatDateTime(value: Date | string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

async function MeetingsContent() {
  const user = await requireRole("STUDENT");

  const [meetings, studentInfo, myRequests] = await Promise.all([
    getStudentMeetings(user.id),
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        department: true,
        mentor: { select: { id: true, name: true, active: true } },
      },
    }),
    prisma.meetingRequest.findMany({
      where: { studentId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        targetRole: true,
        topic: true,
        message: true,
        preferredDate: true,
        status: true,
        scheduledDate: true,
        venueOrLink: true,
        responseNote: true,
        createdAt: true,
        targetUser: { select: { name: true, department: true } },
      },
    }),
  ]);

  const hodUser =
    studentInfo?.department && studentInfo.department.trim()
      ? await prisma.user.findFirst({
          where: {
            role: "HOD",
            active: true,
            department: studentInfo.department,
          },
          select: { id: true, name: true, department: true },
          orderBy: { createdAt: "asc" },
        })
      : null;

  const mentorInfo =
    studentInfo?.mentor && studentInfo.mentor.active
      ? { name: studentInfo.mentor.name }
      : null;

  const hodInfo = hodUser
    ? { name: hodUser.name, department: hodUser.department }
    : null;

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/meetings")}
      title="My Meetings"
    >
      <div className="space-y-6">
        {/* Request a Meeting */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">Request a Meeting</CardTitle>
            <CardDescription className="text-white/55">
              Reach out directly to your assigned Mentor or your Department HOD to schedule a support session.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RequestMeetingForm mentorInfo={mentorInfo} hodInfo={hodInfo} />
          </CardContent>
        </Card>

        {/* My Meeting Requests */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base text-white">My Meeting Requests</CardTitle>
                <CardDescription className="text-white/55">
                  Live status of requests sent to your Mentor or Department HOD, including confirmed schedules and venues.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-white/15 bg-white/[0.03] text-xs font-mono text-white/75"
              >
                {myRequests.length} {myRequests.length === 1 ? "request" : "requests"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {myRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0B10] px-4 py-8 text-center">
                <MessageSquare
                  className="mx-auto mb-2 h-5 w-5 text-white/35"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-white/75">
                  No meeting requests submitted yet
                </p>
                <p className="mt-1 text-xs text-white/45">
                  Use the request form above to book time with your Mentor or HOD.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {myRequests.map((req) => {
                  const style = MEETING_STATUS_STYLES[req.status];
                  return (
                    <li
                      key={req.id}
                      className="rounded-xl border border-white/10 bg-[#0B0B10] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-white">{req.topic}</p>
                            <Badge
                              variant="outline"
                              className="border-white/15 bg-white/[0.04] text-[10px] font-medium text-white/75"
                            >
                              To {req.targetRole === "HOD" ? "Department HOD" : "Mentor"} ·{" "}
                              {req.targetUser.name}
                            </Badge>
                          </div>
                          <p className="text-xs text-white/45">
                            Submitted {formatDateTime(req.createdAt)}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-medium ${style.className}`}
                        >
                          {style.label}
                        </Badge>
                      </div>

                      <p className="text-xs leading-relaxed text-white/75">{req.message}</p>

                      {req.preferredDate && (
                        <p className="inline-flex items-center gap-1.5 text-xs text-white/50">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Preferred slot: {formatDateTime(req.preferredDate)}
                        </p>
                      )}

                      {(req.scheduledDate || req.venueOrLink || req.responseNote) && (
                        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 space-y-1.5 text-xs">
                          {req.scheduledDate && (
                            <p className="flex items-center gap-1.5 font-medium text-[#ECF59B]">
                              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              Confirmed Time: {formatDateTime(req.scheduledDate)}
                            </p>
                          )}
                          {req.venueOrLink && (
                            <p className="flex items-center gap-1.5 text-white/80">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C4E1F9]" aria-hidden="true" />
                              Venue / Link: {req.venueOrLink}
                            </p>
                          )}
                          {req.responseNote && (
                            <p className="border-l-2 border-[#ECF59B]/50 pl-2.5 text-white/70">
                              {req.responseNote}
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Scheduled Intervention Meetings */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              Scheduled Intervention Meetings
            </CardTitle>
            <CardDescription className="text-white/55">
              Mentor-logged counselling sessions. Only notes explicitly shared with you are visible.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {meetings.length === 0 ? (
              <p className="py-6 text-center text-sm text-white/50">
                No intervention meetings logged yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {meetings.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl border border-white/10 bg-[#0B0B10] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-white">
                          {TYPE_LABELS[m.type] ?? m.type.replace(/_/g, " ")}
                        </p>
                        <p className="text-xs text-white/55">
                          with {m.mentorName} · {formatDateTime(m.meetingDate)}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="border-white/15 bg-white/[0.04] text-[10px] text-white/80"
                      >
                        {m.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    {m.sharedNotes && (
                      <p className="border-l-2 border-[#ECF59B]/60 pl-3 text-xs text-white/70">
                        {m.sharedNotes}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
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
        <RadarLoader label="LOADING MEETINGS & REQUESTS..." showSkeletons />
      }
    >
      <MeetingsContent />
    </Suspense>
  );
}
