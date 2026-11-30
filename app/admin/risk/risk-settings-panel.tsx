"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { RiskModelSettings } from "@/lib/risk/types";
import type { WhatIfSimulationResult } from "@/lib/admin/risk-settings";
import {
  recalculateNowAction,
  restoreRiskSettingsAction,
  saveRiskSettingsAction,
  simulateRiskAction,
} from "@/app/admin/risk/actions";
import { Button } from "@/components/ui/button";
import { RiskBadge } from "@/components/risk-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface HistoryRow {
  id: string;
  createdAt: string;
  changedByName: string;
  settings: RiskModelSettings;
}

export function RiskSettingsPanel({
  initialSettings,
  history,
}: {
  initialSettings: RiskModelSettings;
  history: HistoryRow[];
}) {
  const router = useRouter();

  const [attendancePct, setAttendancePct] = React.useState(
    Math.round(initialSettings.weights.attendance * 100)
  );
  const [marksPct, setMarksPct] = React.useState(
    Math.round(initialSettings.weights.marks * 100)
  );
  const [assignmentsPct, setAssignmentsPct] = React.useState(
    Math.round(initialSettings.weights.assignments * 100)
  );
  const [trendPct, setTrendPct] = React.useState(
    Math.round(initialSettings.weights.trend * 100)
  );
  const [mediumStart, setMediumStart] = React.useState(
    initialSettings.thresholds.lowMax
  );
  const [highStart, setHighStart] = React.useState(
    initialSettings.thresholds.mediumMax
  );
  const [attendanceLimit, setAttendanceLimit] = React.useState(
    initialSettings.limits.attendancePct
  );
  const [passMark, setPassMark] = React.useState(
    initialSettings.limits.passMarksPct
  );

  React.useEffect(() => {
    setAttendancePct(Math.round(initialSettings.weights.attendance * 100));
    setMarksPct(Math.round(initialSettings.weights.marks * 100));
    setAssignmentsPct(Math.round(initialSettings.weights.assignments * 100));
    setTrendPct(Math.round(initialSettings.weights.trend * 100));
    setMediumStart(initialSettings.thresholds.lowMax);
    setHighStart(initialSettings.thresholds.mediumMax);
    setAttendanceLimit(initialSettings.limits.attendancePct);
    setPassMark(initialSettings.limits.passMarksPct);
  }, [initialSettings]);

  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [savedVersion, setSavedVersion] = React.useState<number | null>(null);
  const [recalcMsg, setRecalcMsg] = React.useState<string | null>(null);
  const [simulation, setSimulation] =
    React.useState<WhatIfSimulationResult | null>(null);

  const weightsSum = attendancePct + marksPct + assignmentsPct + trendPct;

  function currentPayload() {
    return {
      attendancePct,
      marksPct,
      assignmentsPct,
      trendPct,
      mediumStart,
      highStart,
      attendanceLimit,
      passMark,
    };
  }

  async function handleSimulate() {
    setPending(true);
    setError(null);
    setSimulation(null);
    const res = await simulateRiskAction(currentPayload());
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSimulation(res.result);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setSavedVersion(null);
    setRecalcMsg(null);
    const res = await saveRiskSettingsAction(currentPayload());
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSavedVersion(res.newVersion);
    router.refresh();
  }

  async function handleRecalculateAfterSave() {
    setPending(true);
    const res = await recalculateNowAction();
    setPending(false);
    if (res.ok) {
      setRecalcMsg(
        res.status === "SKIPPED"
          ? `Skipped: ${res.reason ?? "Outside calendar"}`
          : `Recalculated: ${res.processed} processed, ${res.failed} failed.`
      );
      router.refresh();
    } else {
      setRecalcMsg(res.error);
    }
  }

  async function handleRestore(historyId: string) {
    setPending(true);
    setError(null);
    const res = await restoreRiskSettingsAction(historyId);
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSavedVersion(res.newVersion);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            Edit Risk Model Settings (Current: v{initialSettings.version})
          </CardTitle>
          <CardDescription>
            Weights must sum to 100%. Run a what-if simulation before saving to preview changes without modifying the database.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase text-muted-foreground">
                  Factor Weights (%)
                </span>
                <span
                  className={`text-xs font-medium ${
                    weightsSum === 100
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  Sum: {weightsSum}% {weightsSum === 100 ? "✓" : "(must equal 100%)"}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <label className="space-y-1 text-xs">
                  <span className="text-muted-foreground">Attendance (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={attendancePct}
                    onChange={(e) => setAttendancePct(Number(e.target.value))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-muted-foreground">Internal Marks (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={marksPct}
                    onChange={(e) => setMarksPct(Number(e.target.value))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-muted-foreground">Assignments (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={assignmentsPct}
                    onChange={(e) => setAssignmentsPct(Number(e.target.value))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1 text-xs">
                  <span className="text-muted-foreground">Trend (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={trendPct}
                    onChange={(e) => setTrendPct(Number(e.target.value))}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">MEDIUM Start (score ≥)</span>
                <input
                  type="number"
                  min={1}
                  max={98}
                  value={mediumStart}
                  onChange={(e) => setMediumStart(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">HIGH Start (score &gt;)</span>
                <input
                  type="number"
                  min={2}
                  max={99}
                  value={highStart}
                  onChange={(e) => setHighStart(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Attendance Limit (%)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={attendanceLimit}
                  onChange={(e) => setAttendanceLimit(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Pass Mark (%)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={passMark}
                  onChange={(e) => setPassMark(Number(e.target.value))}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </label>
            </div>

            {error && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            {savedVersion !== null && (
              <div className="rounded-md border border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40 p-3 flex items-center justify-between gap-3 flex-wrap text-xs">
                <span className="text-emerald-800 dark:text-emerald-300 font-medium">
                  Saved settings as v{savedVersion}.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={handleRecalculateAfterSave}
                >
                  Recalculate now
                </Button>
              </div>
            )}

            {recalcMsg && (
              <p className="text-xs text-muted-foreground">{recalcMsg}</p>
            )}

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={handleSimulate}
              >
                What-if simulation
              </Button>
              <Button type="submit" size="sm" disabled={pending}>
                Save settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* What-if simulation results */}
      {simulation && (
        <Card className="shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">What-If Simulation Results</CardTitle>
            <CardDescription>
              In-memory preview across {simulation.totalStudents} active students (no changes saved).{" "}
              <strong>{simulation.changedCount}</strong> would change level;{" "}
              <strong>{simulation.newlyHighCount}</strong> would newly become HIGH risk.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {simulation.changedCount === 0 ? (
              <p className="text-sm text-muted-foreground">
                No students would change risk level under the proposed settings.
              </p>
            ) : (
              <>
                <div className="rounded-md border border-border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Transition</TableHead>
                        <TableHead className="text-right">Students</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {simulation.transitions.map((t) => (
                        <TableRow key={`${t.from}-${t.to}`}>
                          <TableCell className="text-sm font-medium">
                            {t.from} → {t.to}
                          </TableCell>
                          <TableCell className="text-right text-sm">
                            {t.count}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {simulation.sampleChanged.length > 0 && (
                  <div className="rounded-md border border-border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Sample Student (Admin Only)</TableHead>
                          <TableHead>Current</TableHead>
                          <TableHead>Simulated</TableHead>
                          <TableHead className="text-right">Score Change</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {simulation.sampleChanged.map((s) => (
                          <TableRow key={s.id}>
                            <TableCell className="text-sm font-medium">
                              {s.name}
                            </TableCell>
                            <TableCell className="text-xs">
                              {s.fromLevel === "NONE" ? (
                                "NONE"
                              ) : (
                                <RiskBadge level={s.fromLevel} />
                              )}
                            </TableCell>
                            <TableCell className="text-xs">
                              <RiskBadge level={s.toLevel} />
                            </TableCell>
                            <TableCell className="text-right text-xs text-muted-foreground">
                              {s.oldScore !== null ? Math.round(s.oldScore) : "—"} →{" "}
                              {Math.round(s.newScore)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Settings History */}
      <Card className="shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Settings History</CardTitle>
          <CardDescription>
            Previous versions saved before updates. Restore any version to create a new active version.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {history.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No previous settings versions recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Version</TableHead>
                  <TableHead>Changed By</TableHead>
                  <TableHead>Weights (A/M/As/T)</TableHead>
                  <TableHead>Thresholds</TableHead>
                  <TableHead>Saved At</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="text-sm font-medium">
                      v{h.settings.version}
                    </TableCell>
                    <TableCell className="text-sm">{h.changedByName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {Math.round(h.settings.weights.attendance * 100)} /{" "}
                      {Math.round(h.settings.weights.marks * 100)} /{" "}
                      {Math.round(h.settings.weights.assignments * 100)} /{" "}
                      {Math.round(h.settings.weights.trend * 100)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      M≥{h.settings.thresholds.lowMax}, H&gt;
                      {h.settings.thresholds.mediumMax}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {h.createdAt.slice(0, 16).replace("T", " ")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => handleRestore(h.id)}
                      >
                        Restore this version
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
