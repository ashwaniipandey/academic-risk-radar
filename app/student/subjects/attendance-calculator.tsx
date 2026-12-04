"use client";

import * as React from "react";
import { AlertCircle, Calculator, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import {
  calcLecturesNeeded,
  deriveDisplayLectureCounts,
} from "@/lib/attendance";
import type { StudentSubjectRecord } from "@/lib/student/queries";

interface Props {
  subjects: StudentSubjectRecord[];
  defaultTarget?: number;
  overallTotals?: {
    held: number;
    attended: number;
  };
}

const TARGET_PRESETS = [75, 80, 85] as const;

export function AttendanceCalculator({
  subjects,
  defaultTarget = 75,
  overallTotals,
}: Props) {
  const [selection, setSelection] = React.useState<string>(
    overallTotals && overallTotals.held > 0
      ? "__OVERALL__"
      : (subjects[0]?.subjectId ?? "")
  );
  const [held, setHeld] = React.useState("");
  const [attended, setAttended] = React.useState("");
  const [target, setTarget] = React.useState(String(defaultTarget));

  React.useEffect(() => {
    if (selection === "__OVERALL__" && overallTotals) {
      setHeld(String(overallTotals.held));
      setAttended(String(overallTotals.attended));
      return;
    }

    const rec = subjects.find((s) => s.subjectId === selection);
    if (rec) {
      const counts = deriveDisplayLectureCounts({
        lecturesHeld: rec.lecturesHeld,
        lecturesAttended: rec.lecturesAttended,
        attendancePct: rec.attendancePct,
      });
      setHeld(String(counts.lecturesHeld));
      setAttended(String(counts.lecturesAttended));
    } else {
      setHeld("");
      setAttended("");
    }
  }, [selection, subjects, overallTotals]);

  const parsedHeld = Number(held);
  const maxAttendedAttr =
    held.trim() !== "" && Number.isFinite(parsedHeld) && parsedHeld >= 0
      ? Math.round(parsedHeld)
      : undefined;

  const result = React.useMemo(() => {
    if (held.trim() === "" || attended.trim() === "") return null;
    const h = Number(held);
    const a = Number(attended);
    const t = target.trim() === "" ? defaultTarget : Number(target);
    if (!Number.isFinite(h) || !Number.isFinite(a) || !Number.isFinite(t)) {
      return null;
    }
    return calcLecturesNeeded(h, a, t);
  }, [held, attended, target, defaultTarget]);

  const isZeroHeld =
    result && !result.invalid && Math.round(parsedHeld) === 0;

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
  }

  return (
    <form onSubmit={handleCalculate} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label
            htmlFor="calc-subject"
            className="text-xs font-medium text-muted-foreground"
          >
            Scope / Subject
          </label>
          <select
            id="calc-subject"
            value={selection}
            onChange={(e) => setSelection(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
          >
            {overallTotals && overallTotals.held > 0 && (
              <option value="__OVERALL__">
                Overall Aggregate ({overallTotals.attended}/{overallTotals.held})
              </option>
            )}
            {subjects.map((s) => (
              <option key={s.subjectId} value={s.subjectId}>
                {s.subjectName} ({s.subjectCode})
              </option>
            ))}
            <option value="">— Custom Manual Input —</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="calc-held"
            className="text-xs font-medium text-muted-foreground"
          >
            Lectures Held So Far
          </label>
          <input
            id="calc-held"
            type="number"
            min="0"
            value={held}
            onChange={(e) => setHeld(e.target.value)}
            placeholder="e.g. 40"
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="calc-attended"
            className="text-xs font-medium text-muted-foreground"
          >
            Lectures Attended
          </label>
          <input
            id="calc-attended"
            type="number"
            min="0"
            max={maxAttendedAttr}
            value={attended}
            onChange={(e) => setAttended(e.target.value)}
            placeholder="e.g. 28"
            className={`w-full rounded-xl border bg-[#09090B] px-3 py-2 font-mono text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 ${
              result?.invalid
                ? "border-[#FB7185] focus:ring-[#FB7185]"
                : "border-white/15 focus:ring-[#ECF59B]"
            }`}
            required
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="calc-target"
              className="text-xs font-medium text-muted-foreground"
            >
              Target %
            </label>
            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Target percentage presets"
            >
              {TARGET_PRESETS.map((preset) => {
                const active = Number(target) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTarget(String(preset))}
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      active
                        ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                        : "border-white/15 bg-[#09090B] text-white/70 hover:border-white/30"
                    }`}
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>
          </div>
          <input
            id="calc-target"
            type="number"
            min="0"
            max="100"
            step="1"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#F8F8FA] focus:outline-none focus:ring-2 focus:ring-[#ECF59B]"
            required
          />
        </div>
      </div>

      {result && result.invalid && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#FB7185] bg-[#4C0519]/90 p-4 text-sm text-[#FFE4E6]"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]"
            aria-hidden="true"
          />
          <p className="font-medium">{result.message}</p>
        </div>
      )}

      {result && !result.invalid && isZeroHeld && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-sm text-white/80"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
          <p className="font-medium">{result.message}</p>
        </div>
      )}

      {result && !result.invalid && !isZeroHeld && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            result.already
              ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-300"
              : result.impossible
                ? "border-rose-400/35 bg-rose-500/15 text-rose-300"
                : "border-[#ECF59B]/40 bg-[#ECF59B]/10 text-[#ECF59B]"
          }`}
        >
          {result.already ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : result.impossible ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Calculator className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p className="font-medium">{result.message}</p>
            <p className="font-mono text-xs opacity-80">
              Current attendance: {result.currentPct.toFixed(1)}% · Target:{" "}
              {target}% · Projected after action: {result.projectedPct.toFixed(1)}%
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
