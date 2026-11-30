"use client";

import * as React from "react";
import { calcLecturesNeeded } from "@/lib/attendance";
import type { StudentSubjectRecord } from "@/lib/student/queries";

interface Props {
  subjects: StudentSubjectRecord[];
}

export function AttendanceCalculator({ subjects }: Props) {
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.subjectId ?? "");
  const [held, setHeld] = React.useState("");
  const [attended, setAttended] = React.useState("");
  const [target, setTarget] = React.useState("75");
  const [result, setResult] = React.useState<ReturnType<typeof calcLecturesNeeded> | null>(null);

  // Pre-fill when subject changes
  React.useEffect(() => {
    const rec = subjects.find((s) => s.subjectId === subjectId);
    if (rec) {
      // We don't have total held in our data, but we can estimate from assignmentsTotal as a proxy
      // — leave held blank for user to fill
      setHeld("");
      setAttended("");
    }
  }, [subjectId, subjects]);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const h = parseFloat(held);
    const a = parseFloat(attended);
    const t = parseFloat(target);
    if (isNaN(h) || isNaN(a) || isNaN(t)) return;
    setResult(calcLecturesNeeded(h, a, t));
  }

  return (
    <form onSubmit={handleCalculate} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Subject</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {subjects.map((s) => (
              <option key={s.subjectId} value={s.subjectId}>
                {s.subjectName} ({s.subjectCode})
              </option>
            ))}
            <option value="">— Custom —</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Lectures held</label>
          <input
            type="number"
            min="0"
            value={held}
            onChange={(e) => setHeld(e.target.value)}
            placeholder="e.g. 40"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Lectures attended</label>
          <input
            type="number"
            min="0"
            value={attended}
            onChange={(e) => setAttended(e.target.value)}
            placeholder="e.g. 28"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Target %</label>
          <input
            type="number"
            min="0"
            max="100"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            required
          />
        </div>
      </div>

      <button
        type="submit"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        Calculate
      </button>

      {result && (
        <div
          className={`rounded-md border p-4 text-sm ${
            result.already
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              : result.impossible
              ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300"
              : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          }`}
        >
          {result.message}
        </div>
      )}
    </form>
  );
}
