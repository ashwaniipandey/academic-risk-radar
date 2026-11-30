"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HorizonDays, HorizonResult } from "@/lib/impact/analysis";

export function ImpactComparisonChart({
  horizons,
}: {
  horizons: Record<HorizonDays, HorizonResult>;
}) {
  const chartData = ([30, 60, 90] as const)
    .map((h) => horizons[h])
    .filter((res) => !res.insufficient)
    .map((res) => ({
      horizon: `${res.horizonDays} days`,
      Intervention: res.meanTreated,
      Comparison: res.meanComparison,
    }));

  if (chartData.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Impact appears after interventions are at least 30 days old and risk scores exist for those dates (minimum 5 treated and 5 comparison cases per horizon).
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey="horizon" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <ReferenceLine y={0} stroke="currentColor" strokeOpacity={0.35} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Intervention" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Comparison" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
