"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Users } from "lucide-react";
import { bulkAssignMentorAction, type UserRow } from "@/app/admin/users/actions";

interface Mentor {
  id: string;
  name: string;
  department: string | null;
}

interface MentorMapPanelProps {
  students: UserRow[];
  mentors: Mentor[];
  unassignedCount: number;
}

export function MentorMapPanel({
  students,
  mentors,
  unassignedCount,
}: MentorMapPanelProps) {
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [mentorId, setMentorId] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<{ ok: boolean; text: string } | null>(null);

  function toggleStudent(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === students.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(students.map((s) => s.id)));
    }
  }

  async function handleAssign() {
    setLoading(true);
    setMessage(null);
    const result = await bulkAssignMentorAction([...selectedIds], mentorId);
    setLoading(false);
    if (!result.ok) {
      setMessage({ ok: false, text: result.error });
      return;
    }
    setMessage({ ok: true, text: `Assigned ${result.data.count} student(s).` });
    setSelectedIds(new Set());
    setMentorId("");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Users className="h-4 w-4" aria-hidden="true" />
        <span>
          <strong className="text-foreground">{unassignedCount}</strong> unassigned student(s)
        </span>
      </div>

      {message && (
        <div
          role="alert"
          className={`rounded-md border px-3 py-2 text-sm ${
            message.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {students.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">No students found.</p>
      ) : (
        <>
          <div className="rounded-md border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-3 py-2 text-left w-8">
                    <Checkbox
                      checked={selectedIds.size === students.length && students.length > 0}
                      onCheckedChange={toggleAll}
                      aria-label="Select all students"
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-medium">Student</th>
                  <th className="px-3 py-2 text-left font-medium">Dept</th>
                  <th className="px-3 py-2 text-left font-medium">Current Mentor</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-3 py-2">
                      <Checkbox
                        checked={selectedIds.has(s.id)}
                        onCheckedChange={() => toggleStudent(s.id)}
                        aria-label={`Select ${s.name}`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-muted-foreground">{s.email}</div>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{s.department ?? "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {s.mentor?.name ?? (
                        <span className="text-amber-600 dark:text-amber-400">Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-48 space-y-1.5">
              <Label htmlFor="assign-mentor">Assign to Mentor</Label>
              <select
                id="assign-mentor"
                value={mentorId}
                onChange={(e) => setMentorId(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Select mentor…</option>
                {mentors.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}{m.department ? ` (${m.department})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <Button
              onClick={handleAssign}
              disabled={loading || selectedIds.size === 0 || !mentorId}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Assign {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
