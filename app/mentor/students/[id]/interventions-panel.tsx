"use client";

import * as React from "react";
import type { InterventionOutcome, InterventionStatus } from "@prisma/client";
import { AlertTriangle, CheckSquare, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  INTERVENTION_TYPES,
  NOTE_TEMPLATES,
  type InterventionTypeValue,
} from "@/lib/mentor/interventions";
import {
  addActionItemAction,
  createInterventionAction,
  deleteActionItemAction,
  editActionItemAction,
  escalateInterventionAction,
  toggleActionItemAction,
  updateInterventionStatusAction,
} from "@/app/mentor/interventions/actions";

export interface InterventionTimelineItem {
  id: string;
  type: string;
  meetingDate: string;
  notes: string;
  sharedNotes: string | null;
  status: InterventionStatus;
  outcome: InterventionOutcome | null;
  followUpDate: string | null;
  baselineRisk: number;
  actionItems: Array<{
    id: string;
    title: string;
    dueDate: string;
    done: boolean;
  }>;
  escalations: Array<{
    id: string;
    toRole: string;
    status: string;
    createdAt: string;
  }>;
}

export function InterventionsPanel({
  studentId,
  interventions,
}: {
  studentId: string;
  interventions: InterventionTimelineItem[];
}) {
  const [type, setType] = React.useState<InterventionTypeValue>("ATTENDANCE_COUNSELLING");
  const [meetingDate, setMeetingDate] = React.useState(
    () => new Date().toISOString().slice(0, 16)
  );
  const [notes, setNotes] = React.useState("");
  const [sharedNotes, setSharedNotes] = React.useState("");
  const [followUpDate, setFollowUpDate] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function applyTemplate(templateId: string) {
    const tpl = NOTE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setType(tpl.type);
    setNotes(tpl.privateNotes);
    setSharedNotes(tpl.sharedNotes);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await createInterventionAction({
      studentId,
      type,
      meetingDate,
      notes,
      sharedNotes: sharedNotes || undefined,
      followUpDate: followUpDate || undefined,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotes("");
    setSharedNotes("");
    setFollowUpDate("");
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">New Intervention</CardTitle>
          <CardDescription>
            Log a mentoring meeting. Baseline risk is captured automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="iv-tpl">Note Template</Label>
                <select
                  id="iv-tpl"
                  defaultValue=""
                  onChange={(e) => applyTemplate(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  <option value="">Choose template (optional)…</option>
                  {NOTE_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="iv-type">Type</Label>
                <select
                  id="iv-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as InterventionTypeValue)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                >
                  {INTERVENTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="iv-date">Meeting Date &amp; Time</Label>
                <Input
                  id="iv-date"
                  type="datetime-local"
                  required
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="iv-notes">Private Notes (Mentor/HOD/Admin only)</Label>
                <textarea
                  id="iv-notes"
                  required
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Confidential mentoring observations..."
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="iv-shared">Shared Notes (Visible to student)</Label>
                <textarea
                  id="iv-shared"
                  rows={3}
                  value={sharedNotes}
                  onChange={(e) => setSharedNotes(e.target.value)}
                  placeholder="Summary and agreed next steps for student..."
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="iv-followup">Follow-up Date (Optional)</Label>
                <Input
                  id="iv-followup"
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-48"
                />
              </div>

              <Button type="submit" disabled={submitting}>
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                Log Intervention
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Intervention Timeline</CardTitle>
          <CardDescription>
            Past meetings, action plans, outcomes, and escalations (newest first).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {interventions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No interventions logged for this student yet.
            </p>
          ) : (
            interventions.map((iv) => (
              <InterventionCard key={iv.id} iv={iv} />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InterventionCard({ iv }: { iv: InterventionTimelineItem }) {
  const [resolveOutcome, setResolveOutcome] =
    React.useState<InterventionOutcome>("IMPROVED");
  const [escalating, setEscalating] = React.useState(false);
  const [escTarget, setEscTarget] = React.useState<"HOD" | "COUNSELLING">("HOD");
  const [escReason, setEscReason] = React.useState("");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskDue, setTaskDue] = React.useState("");
  const [editingTaskId, setEditingTaskId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDue, setEditDue] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const doneCount = iv.actionItems.filter((a) => a.done).length;
  const totalCount = iv.actionItems.length;

  async function setStatus(status: InterventionStatus, outcome?: InterventionOutcome) {
    setErr(null);
    setBusy(true);
    const res = await updateInterventionStatusAction({
      interventionId: iv.id,
      status,
      outcome,
    });
    setBusy(false);
    if (!res.ok) setErr(res.error);
  }

  async function handleEscalate(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await escalateInterventionAction({
      interventionId: iv.id,
      target: escTarget,
      reason: escReason,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEscalating(false);
    setEscReason("");
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await addActionItemAction({
      interventionId: iv.id,
      title: taskTitle,
      dueDate: taskDue,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setTaskTitle("");
    setTaskDue("");
  }

  async function handleSaveEdit(id: string) {
    setErr(null);
    setBusy(true);
    const res = await editActionItemAction({
      id,
      title: editTitle,
      dueDate: editDue,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditingTaskId(null);
  }

  return (
    <div className="rounded-md border border-border p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">
              {iv.type.replace(/_/g, " ")}
            </span>
            <Badge variant="outline">{iv.status}</Badge>
            {iv.outcome && <Badge variant="secondary">{iv.outcome}</Badge>}
            <span className="text-xs text-muted-foreground font-mono">
              Baseline risk: {iv.baselineRisk}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Meeting: {iv.meetingDate.slice(0, 16).replace("T", " ")}
            {iv.followUpDate ? ` · Follow-up: ${iv.followUpDate.slice(0, 10)}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {iv.status === "OPEN" && (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => setStatus("IN_PROGRESS")}
            >
              Start Progress
            </Button>
          )}
          {iv.status !== "RESOLVED" && (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Resolution outcome"
                value={resolveOutcome}
                onChange={(e) => setResolveOutcome(e.target.value as InterventionOutcome)}
                className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
              >
                <option value="IMPROVED">IMPROVED</option>
                <option value="NO_CHANGE">NO_CHANGE</option>
                <option value="ESCALATED">ESCALATED</option>
              </select>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => setStatus("RESOLVED", resolveOutcome)}
              >
                Resolve
              </Button>
            </div>
          )}
          <Button
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={() => setEscalating((v) => !v)}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Escalate
          </Button>
        </div>
      </div>

      {err && (
        <p role="alert" className="text-xs text-destructive">
          {err}
        </p>
      )}

      {escalating && (
        <form
          onSubmit={handleEscalate}
          className="rounded-md border border-red-200 bg-red-50/50 dark:border-red-900 dark:bg-red-950/30 p-3 space-y-2"
        >
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Escalation target"
              value={escTarget}
              onChange={(e) => setEscTarget(e.target.value as "HOD" | "COUNSELLING")}
              className="h-8 rounded-md border border-input bg-card px-2 text-xs"
            >
              <option value="HOD">HOD</option>
              <option value="COUNSELLING">COUNSELLING</option>
            </select>
            <Input
              required
              placeholder="Reason for escalation..."
              value={escReason}
              onChange={(e) => setEscReason(e.target.value)}
              className="flex-1 h-8 text-xs"
            />
            <Button type="submit" size="sm" variant="destructive" disabled={busy}>
              Confirm Escalation
            </Button>
          </div>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <div className="rounded bg-muted/40 p-2.5">
          <p className="font-medium text-muted-foreground mb-1">Private Notes</p>
          <p>{iv.notes}</p>
        </div>
        <div className="rounded bg-muted/40 p-2.5">
          <p className="font-medium text-muted-foreground mb-1">Shared Notes</p>
          <p>{iv.sharedNotes || "—"}</p>
        </div>
      </div>

      <div className="pt-2 border-t border-border space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium inline-flex items-center gap-1.5">
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Action Plan ({doneCount}/{totalCount} completed)
          </span>
        </div>

        {iv.actionItems.length > 0 && (
          <ul className="space-y-1.5">
            {iv.actionItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                {editingTaskId === item.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="h-7 text-xs"
                    />
                    <Input
                      type="date"
                      value={editDue}
                      onChange={(e) => setEditDue(e.target.value)}
                      className="h-7 w-36 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleSaveEdit(item.id)}
                      disabled={busy}
                    >
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingTaskId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={item.done}
                        onCheckedChange={(checked) =>
                          toggleActionItemAction(item.id, Boolean(checked))
                        }
                      />
                      <span className={item.done ? "line-through text-muted-foreground" : ""}>
                        {item.title}
                      </span>
                      <span className="text-muted-foreground">
                        (due {item.dueDate.slice(0, 10)})
                      </span>
                    </label>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => {
                          setEditingTaskId(item.id);
                          setEditTitle(item.title);
                          setEditDue(item.dueDate.slice(0, 10));
                        }}
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => deleteActionItemAction(item.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAddTask} className="flex flex-wrap gap-2 pt-1">
          <Input
            required
            placeholder="New action item title..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className="flex-1 h-8 text-xs min-w-40"
          />
          <Input
            required
            type="date"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
            className="h-8 w-36 text-xs"
          />
          <Button type="submit" size="sm" variant="outline" disabled={busy}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Task
          </Button>
        </form>
      </div>
    </div>
  );
}
