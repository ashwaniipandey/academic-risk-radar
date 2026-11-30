import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { RadarLoader } from "@/components/ui/radar-loader";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getMentorNavItems } from "@/lib/mentor-nav";
import {
  getMentorUnreadAlerts,
  getStudent360Data,
} from "@/lib/mentor/queries";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { PortalShell } from "@/components/portal-shell";
import { StudentFullProfile } from "@/components/student-360/student-full-profile";
import { InterventionsPanel } from "@/app/mentor/students/[id]/interventions-panel";
import { MentorUmsPanel } from "@/app/mentor/students/[id]/mentor-ums-panel";

async function Student360Content({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("MENTOR")]);

  let profile;
  let student;
  try {
    [profile, student] = await Promise.all([
      getStudentFullProfile(user, id),
      getStudent360Data(user, id),
    ]);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  if (!profile || !student) notFound();

  const alerts = await getMentorUnreadAlerts(user.id);

  return (
    <PortalShell
      userName={user.name ?? user.email ?? "Mentor"}
      role="MENTOR"
      navItems={getMentorNavItems("/mentor/students")}
      title="Student 360"
      alerts={alerts}
    >
      <StudentFullProfile
        profile={profile}
        viewerRole="MENTOR"
        reportUrl={`/api/students/${profile.student.id}/report`}
        backHref="/mentor/students"
        backLabel="Back to Queue"
        extraSlot={
          <div className="space-y-6">
            <MentorUmsPanel
              studentId={profile.student.id}
              studentName={profile.student.name}
              subjects={profile.enrollments.map((e) => ({
                subjectId: e.subjectId,
                subjectCode: e.subjectCode,
                subjectName: e.subjectName,
              }))}
              initialProfile={profile.studentProfile}
            />
            <InterventionsPanel
              studentId={student.id}
              interventions={student.studentInterventions.map((iv) => ({
                id: iv.id,
                type: iv.type,
                meetingDate: iv.meetingDate.toISOString(),
                notes: iv.notes,
                sharedNotes: iv.sharedNotes,
                status: iv.status,
                outcome: iv.outcome,
                followUpDate: iv.followUpDate
                  ? iv.followUpDate.toISOString()
                  : null,
                baselineRisk: iv.baselineRisk,
                actionItems: iv.actionItems.map((a) => ({
                  id: a.id,
                  title: a.title,
                  dueDate: a.dueDate.toISOString(),
                  done: a.done,
                })),
                escalations: iv.escalations.map((e) => ({
                  id: e.id,
                  toRole: e.toRole,
                  status: e.status,
                  createdAt: e.createdAt.toISOString(),
                })),
              }))}
            />
          </div>
        }
      />
    </PortalShell>
  );
}

export default function Student360Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="SYNCHRONIZING STUDENT 360° PROFILE..." showSkeletons />
      }
    >
      <Student360Content params={params} />
    </Suspense>
  );
}
