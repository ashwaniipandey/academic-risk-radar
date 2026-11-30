import { Suspense } from "react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentAllActionItems } from "@/lib/student/queries";
import { PortalShell } from "@/components/portal-shell";
import { ActionItemToggle } from "@/app/student/action-plan/action-item-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const STATUS_BADGE: Record<string, string> = {
  OPEN: "border-blue-300 text-blue-700 dark:text-blue-400",
  IN_PROGRESS: "border-amber-300 text-amber-700 dark:text-amber-400",
  RESOLVED: "border-emerald-300 text-emerald-700 dark:text-emerald-400",
};

async function ActionPlanContent() {
  const user = await requireRole("STUDENT");
  const interventions = await getStudentAllActionItems(user.id);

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
      <div className="space-y-5">
        {interventions.length === 0 || totalOpen === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                🎉 Great job! No pending action items right now.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Keep up the momentum — your mentor will add new tasks when needed.
              </p>
            </CardContent>
          </Card>
        ) : (
          interventions
            .filter((iv) => iv.actionItems.length > 0)
            .map((iv) => (
              <Card key={iv.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm font-semibold">
                      {iv.type.replace(/_/g, " ")}
                    </CardTitle>
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${STATUS_BADGE[iv.status] ?? ""}`}
                    >
                      {iv.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    {iv.actionItems.filter((a) => a.done).length}/{iv.actionItems.length} completed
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
    </PortalShell>
  );
}

export default function StudentActionPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-muted-foreground">Loading action plan…</div>
      }
    >
      <ActionPlanContent />
    </Suspense>
  );
}
