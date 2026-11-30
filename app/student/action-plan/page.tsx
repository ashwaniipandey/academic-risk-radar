import { Suspense } from "react";
import { Calendar, ClipboardList, FileText } from "lucide-react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import {
  getStudentAllActionItems,
  getStudentTasksAndSharedNotes,
} from "@/lib/student/queries";
import { PortalShell } from "@/components/portal-shell";
import { ActionItemToggle } from "@/app/student/action-plan/action-item-toggle";
import { TaskStatusControl } from "@/app/student/action-plan/task-status-control";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const STATUS_BADGE: Record<string, string> = {
  OPEN: "border-sky-400/30 bg-sky-500/15 text-sky-300",
  IN_PROGRESS: "border-amber-400/30 bg-amber-400/15 text-amber-300",
  RESOLVED: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
};

async function ActionPlanContent() {
  const user = await requireRole("STUDENT");
  const [interventions, { tasks, sharedNotes }] = await Promise.all([
    getStudentAllActionItems(user.id),
    getStudentTasksAndSharedNotes(user.id),
  ]);

  const totalOpen = interventions.reduce(
    (sum, iv) => sum + iv.actionItems.filter((a) => !a.done).length,
    0
  );

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/action-plan")}
      title="Action Plan"
    >
      <div className="space-y-6">
        {/* Assigned Faculty & Mentor Tasks */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base text-white">
                  <ClipboardList
                    className="h-4 w-4 text-[#ECF59B]"
                    aria-hidden="true"
                  />
                  Assigned Faculty &amp; Mentor Tasks
                </CardTitle>
                <CardDescription className="text-white/55">
                  Academic and remediation tasks assigned to you. Update your progress directly.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-white/15 font-mono text-xs text-white/75"
              >
                {tasks.filter((t) => t.status !== "COMPLETED").length} active
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0B10] px-4 py-8 text-center">
                <p className="text-sm font-medium text-white/75">
                  No assigned tasks right now
                </p>
                <p className="mt-1 text-xs text-white/45">
                  Tasks assigned by your faculty, mentor, or HOD will appear here.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="rounded-xl border border-white/10 bg-[#0B0B10] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-white">
                            {task.title}
                          </p>
                          {task.subjectCode && (
                            <Badge
                              variant="outline"
                              className="border-[#86EFAC]/35 bg-[#86EFAC]/10 font-mono text-[10px] text-[#86EFAC]"
                            >
                              {task.subjectCode}
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                          <span>Assigned by {task.assignedByName}</span>
                          <Badge
                            variant="outline"
                            className="border-white/15 text-[10px] text-white/70"
                          >
                            {task.assignedByRole}
                          </Badge>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-white/60">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            Due{" "}
                            {new Date(task.dueDate).toLocaleDateString(undefined, {
                              dateStyle: "medium",
                            })}
                          </span>
                        </div>
                      </div>
                      <TaskStatusControl
                        taskId={task.id}
                        initialStatus={task.status}
                      />
                    </div>
                    {task.description && (
                      <p className="text-xs leading-relaxed text-white/75">
                        {task.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Intervention Action Items */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white/65">
              Mentor Intervention Action Items
            </h2>
            {totalOpen > 0 && (
              <span className="font-mono text-xs text-[#ECF59B]">
                {totalOpen} pending
              </span>
            )}
          </div>

          {interventions.length === 0 ||
          interventions.every((iv) => iv.actionItems.length === 0) ? (
            <Card className="border-white/10 bg-[#111116]">
              <CardContent className="py-10 text-center">
                <p className="text-sm font-medium text-emerald-400">
                  No pending mentor intervention items right now.
                </p>
                <p className="mt-1 text-xs text-white/50">
                  Keep up the momentum — your mentor will add checklist items during sessions when needed.
                </p>
              </CardContent>
            </Card>
          ) : (
            interventions
              .filter((iv) => iv.actionItems.length > 0)
              .map((iv) => (
                <Card key={iv.id} className="border-white/10 bg-[#111116]">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-sm font-semibold text-white">
                        {iv.type.replace(/_/g, " ")}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${STATUS_BADGE[iv.status] ?? ""}`}
                      >
                        {iv.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-white/55">
                      {iv.actionItems.filter((a) => a.done).length}/
                      {iv.actionItems.length} completed
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {iv.actionItems.map((ai) => (
                      <ActionItemToggle
                        key={ai.id}
                        item={{
                          id: ai.id,
                          title: ai.title,
                          dueDate: ai.dueDate.toISOString(),
                          done: ai.done,
                          interventionType: iv.type,
                        }}
                      />
                    ))}
                  </CardContent>
                </Card>
              ))
          )}
        </div>

        {/* Shared Notes from Faculty & Mentors */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <FileText
                className="h-4 w-4 text-[#C8B6FF]"
                aria-hidden="true"
              />
              Shared Notes from Faculty &amp; Mentors
            </CardTitle>
            <CardDescription className="text-white/55">
              Guidance notes explicitly shared with you by your faculty, mentor, or HOD.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sharedNotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-white/50">
                No shared notes yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {sharedNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-xl border border-white/10 bg-[#0B0B10] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-white">
                          {note.title}
                        </p>
                        {note.subjectCode && (
                          <Badge
                            variant="outline"
                            className="border-white/15 font-mono text-[10px] text-[#ECF59B]"
                          >
                            {note.subjectCode}
                          </Badge>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-white/45">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-white/80">
                      {note.content}
                    </p>
                    <p className="text-[11px] text-white/50">
                      Shared by {note.authorName} ({note.authorRole})
                    </p>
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

export default function StudentActionPlanPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader label="LOADING ACTION PLAN..." showSkeletons />
      }
    >
      <ActionPlanContent />
    </Suspense>
  );
}
