"use client";

import * as React from "react";
import { Info } from "lucide-react";
import type { ImpactAnalysisResult } from "@/lib/impact/analysis";
import { INTERVENTION_TYPE_LIST } from "@/lib/impact/analysis";
import type { ImpactFilters } from "@/lib/impact/queries";
import { ImpactComparisonChart } from "@/components/impact/impact-chart";
import { Button } from "@/components/ui/button";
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

function formatPoints(val: number): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(1)}`;
}

export function ImpactDashboard({
  analysis,
  filters,
  basePath,
  isAdmin,
  departments,
}: {
  analysis: ImpactAnalysisResult;
  filters: ImpactFilters;
  basePath: "/hod/impact" | "/admin/impact";
  isAdmin: boolean;
  departments: string[];
}) {
  const [showTooltip, setShowTooltip] = React.useState(false);

  const visibleMentors = analysis.byMentor.filter((m) => !m.insufficient);
  const allHorizonsInsufficient = ([30, 60, 90] as const).every(
    (h) => analysis.horizons[h].insufficient
  );

  return (
    <div className="space-y-6">
      {/* Method note & regression to the mean info */}
      <Card>
        <CardContent className="py-4 flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1 text-sm">
            <p className="font-medium text-foreground">
              This compares similar students but is not a randomised trial, so it shows association, not proof.
            </p>
            <p className="text-xs text-muted-foreground">
              Negative risk change means improvement (risk score decreased).
            </p>
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTooltip((v) => !v)}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              aria-expanded={showTooltip}
              aria-label="Why compare with similar students?"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Why a comparison group?
            </button>
            {showTooltip && (
              <div
                role="tooltip"
                className="absolute right-0 mt-2 w-72 rounded-md border border-border bg-card p-3 text-xs text-foreground shadow-sm z-30"
              >
                Very high-risk students often improve on their own, so we compare with similar students who got no intervention (regression to the mean).
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <form method="GET" action={basePath} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
            {isAdmin && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Department
                </label>
                <select
                  name="department"
                  defaultValue={filters.department ?? "ALL"}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                From date
              </label>
              <input
                type="date"
                name="dateFrom"
                defaultValue={filters.dateFrom ?? ""}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                To date
              </label>
              <input
                type="date"
                name="dateTo"
                defaultValue={filters.dateTo ?? ""}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Intervention type
              </label>
              <select
                name="type"
                defaultValue={filters.type ?? "ALL"}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="ALL">All Types</option>
                {INTERVENTION_TYPE_LIST.map((t) => (
                  <option key={t} value={t}>
                    {t.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Starting risk band
              </label>
              <div className="flex gap-2">
                <select
                  name="riskBand"
                  defaultValue={filters.riskBand ?? "ALL"}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="ALL">Medium & High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
                <Button type="submit" size="sm">
                  Apply
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {analysis.totalInterventions === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Impact appears after interventions are at least 30 days old and risk scores exist for those dates.
          </CardContent>
        </Card>
      )}

      {/* Headline cards for 30 / 60 / 90 days */}
      <div className="grid gap-4 md:grid-cols-3">
        {([30, 60, 90] as const).map((h) => {
          const res = analysis.horizons[h];
          return (
            <Card key={h}>
              <CardHeader className="pb-2">
                <CardDescription>{h}-Day Horizon</CardDescription>
                <CardTitle className="text-base">
                  {res.insufficient
                    ? "Not enough data yet"
                    : `Difference: ${formatPoints(res.difference!)} points`}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5 text-muted-foreground">
                {res.insufficient ? (
                  <p>
                    Requires at least 5 treated and 5 comparison cases with scores within ±7 days of {h} days.
                  </p>
                ) : (
                  <>
                    <p className="text-foreground font-medium">
                      Average risk change: intervention{" "}
                      {formatPoints(res.meanTreated!)} points vs comparison{" "}
                      {formatPoints(res.meanComparison!)} points
                    </p>
                    <p>
                      95% CI: [{formatPoints(res.ciLow!)}, {formatPoints(res.ciHigh!)}] · Cohen&apos;s d: {res.cohensD?.toFixed(2)}
                    </p>
                    <p>
                      Cases: {res.treatedCount} treated, {res.comparisonCount} comparison
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Grouped Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Mean Risk Change: Intervention vs Comparison
          </CardTitle>
          <CardDescription>
            {allHorizonsInsufficient
              ? "Impact appears after interventions are at least 30 days old and risk scores exist for those dates."
              : "Lower (more negative) values indicate greater reduction in risk score."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ImpactComparisonChart horizons={analysis.horizons} />
        </CardContent>
      </Card>

      {/* Breakdown by intervention type */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Breakdown by Intervention Type</CardTitle>
          <CardDescription>
            60-day mean risk change and recorded outcomes (rows under 5 cases are hidden for reliability).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Cases</TableHead>
                <TableHead className="text-right">Mean Change (60d)</TableHead>
                <TableHead className="text-right">Improved / No Change / Escalated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.byType.map((row) => (
                <TableRow key={row.type}>
                  <TableCell className="font-medium text-sm">
                    {row.type.replace(/_/g, " ")}
                  </TableCell>
                  {row.insufficient ? (
                    <TableCell
                      colSpan={3}
                      className="text-right text-xs text-muted-foreground"
                    >
                      Not enough cases
                    </TableCell>
                  ) : (
                    <>
                      <TableCell className="text-right text-sm">{row.cases}</TableCell>
                      <TableCell className="text-right text-sm">
                        {row.meanChange60d !== null
                          ? `${formatPoints(row.meanChange60d)} pts`
                          : "No 60d data"}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {row.outcomes.IMPROVED} / {row.outcomes.NO_CHANGE} /{" "}
                        {row.outcomes.ESCALATED}
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Mentor-wise table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Mentor-Wise Summary (60-Day)</CardTitle>
          <CardDescription>
            Use as a conversation starter, not a performance rating. Mentors with fewer than 5 cases are hidden.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {visibleMentors.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              Not enough cases per mentor yet (minimum 5 cases with 60-day follow-up scores required).
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mentor</TableHead>
                  <TableHead className="text-right">Cases</TableHead>
                  <TableHead className="text-right">Treated Mean Change</TableHead>
                  <TableHead className="text-right">Comparison Mean Change</TableHead>
                  <TableHead className="text-right">Difference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleMentors.map((m) => (
                  <TableRow key={m.mentorId}>
                    <TableCell className="font-medium text-sm">
                      {m.mentorName}
                    </TableCell>
                    <TableCell className="text-right text-sm">{m.cases}</TableCell>
                    <TableCell className="text-right text-sm">
                      {formatPoints(m.meanTreatedChange!)} pts
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {formatPoints(m.meanComparisonChange!)} pts
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatPoints(m.difference!)} pts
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
