import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { RadarLoader } from "@/components/ui/radar-loader";
import { PermissionError, requireRole } from "@/lib/permissions";
import { getHodNavItems } from "@/lib/hod-nav";
import { getHodStudentDetail } from "@/lib/hod/queries";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { PortalShell } from "@/components/portal-shell";
import { StudentFullProfile } from "@/components/student-360/student-full-profile";
import { HodStudentActions } from "@/app/hod/students/[id]/hod-student-actions";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function HodStudentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireRole("HOD")]);

  let profile;
  let student;
  try {
    [profile, student] = await Promise.all([
      getStudentFullProfile(user, id),
      getHodStudentDetail(user, id),
    ]);
  } catch (err) {
    if (err instanceof PermissionError && err.status === 403) {
      redirect("/403");
    }
    throw err;
  }

  if (!profile || !student) notFound();

  return (
    <PortalShell
      userName={user.name ?? "HOD"}
      role={user.role}
      navItems={getHodNavItems("/hod/unattended")}
      title={`Student Summary · ${profile.student.name}`}
    >
      <StudentFullProfile
        profile={profile}
        viewerRole="HOD"
        reportUrl={`/api/students/${profile.student.id}/report`}
        backHref="/hod/unattended"
        backLabel="Back"
        extraSlot={
          <div className="space-y-6">
            <HodStudentActions
              studentId={profile.student.id}
              studentName={profile.student.name}
              subjects={profile.enrollments.map((e) => ({
                subjectId: e.subjectId,
                subjectCode: e.subjectCode,
                subjectName: e.subjectName,
              }))}
            />
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Interventions Timeline (Read-Only)
                </CardTitle>
                <CardDescription>
                  Includes both shared notes and private mentor notes visible to
                  HOD.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {student.studentInterventions.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">
                    No interventions recorded for this student yet.
                  </p>
                ) : (
                  <ul className="space-y-4">
                    {student.studentInterventions.map((iv) => (
                      <li
                        key={iv.id}
                        className="rounded-xl border border-white/10 bg-[#09090B] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <p className="text-sm font-semibold">
                              {iv.type.replace(/_/g, " ")}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Mentor: {iv.mentor.name} · Meeting:{" "}
                              {iv.meetingDate.toLocaleDateString()} · Baseline
                              risk: {Math.round(iv.baselineRisk)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{iv.status}</Badge>
                            {iv.outcome && (
                              <Badge variant="outline">{iv.outcome}</Badge>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1 text-sm">
                          <p>
                            <span className="font-medium text-xs uppercase text-muted-foreground">
                              Private Notes:{" "}
                            </span>
                            {iv.notes}
                          </p>
                          {iv.sharedNotes && (
                            <p>
                              <span className="font-medium text-xs uppercase text-muted-foreground">
                                Shared Notes:{" "}
                              </span>
                              {iv.sharedNotes}
                            </p>
                          )}
                        </div>

                        {iv.actionItems.length > 0 && (
                          <div className="pt-1">
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Action Items (
                              {iv.actionItems.filter((a) => a.done).length}/
                              {iv.actionItems.length} done):
                            </p>
                            <ul className="space-y-1 text-xs">
                              {iv.actionItems.map((ai) => (
                                <li
                                  key={ai.id}
                                  className={
                                    ai.done
                                      ? "line-through text-muted-foreground"
                                      : "text-foreground"
                                  }
                                >
                                  • {ai.title} (due{" "}
                                  {ai.dueDate.toLocaleDateString()})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        }
      />
    </PortalShell>
  );
}

export default function HodStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <RadarLoader label="SYNCHRONIZING STUDENT 360° SUMMARY..." showSkeletons />
      }
    >
      <HodStudentDetailContent params={params} />
    </Suspense>
  );
}
