"use client";

import * as React from "react";
import { calcLecturesNeeded } from "@/lib/attendance";
import type { StudentSubjectRecord } from "@/lib/student/queries";

interface Props {
  subjects: StudentSubjectRecord[];
  defaultTarget?: number;
}

export function AttendanceCalculator({ subjects, defaultTarget = 75 }: Props) {
  const [subjectId, setSubjectId] = React.useState(subjects[0]?.subjectId ?? "");
  const [held, setHeld] = React.useState("");
  const [attended, setAttended] = React.useState("");
  const [target, setTarget] = React.useState(String(defaultTarget));
  const [result, setResult] = React.useState<ReturnType<typeof calcLecturesNeeded> | null>(null);

  React.useEffect(() => {
    const rec = subjects.find((s) => s.subjectId === subjectId);
    if (
      rec &&
      rec.lecturesHeld != null &&
      rec.lecturesHeld > 0 &&
      rec.lecturesAttended != null
    ) {
      setHeld(String(rec.lecturesHeld));
      setAttended(String(rec.lecturesAttended));
      setResult(calcLecturesNeeded(rec.lecturesHeld, rec.lecturesAttended, defaultTarget));
    } else {
      setHeld("");
      setAttended("");
      setResult(null);
    }
  }, [subjectId, subjects, defaultTarget]);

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
          <label htmlFor="calc-subject" className="text-xs font-medium text-muted-foreground">
            Subject
          </label>
          <select
            id="calc-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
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
          <label htmlFor="calc-held" className="text-xs font-medium text-muted-foreground">
            Lectures held so far
          </label>
          <input
            id="calc-held"
            type="number"
            min="0"
            value={held}
            onChange={(e) => setHeld(e.target.value)}
            placeholder="e.g. 40"
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
            required
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="calc-attended" className="text-xs font-medium text-muted-foreground">
            Lectures attended
          </label>
          <input
            id="calc-attended"
            type="number"
            min="0"
            value={attended}
            onChange={(e) => setAttended(e.target.value)}
            placeholder="e.g. 28"
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
            required
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="calc-target" className="text-xs font-medium text-muted-foreground">
            Target %
          </label>
          <input
            id="calc-target"
            type="number"
            min="0"
            max="100"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
            required
          />
        </div>
      </div>

      <button
        type="submit"
        className="rounded-full bg-[#ECF59B] px-5 py-2 text-sm font-semibold text-[#09090B] hover:bg-white transition-colors"
      >
        Calculate
      </button>

      {result && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            result.already
              ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
              : result.impossible
              ? "border-rose-400/30 bg-rose-500/15 text-rose-300"
              : "border-amber-400/30 bg-amber-400/15 text-amber-300"
          }`}
        >
          {result.message}
        </div>
      )}
    </form>
  );
}
