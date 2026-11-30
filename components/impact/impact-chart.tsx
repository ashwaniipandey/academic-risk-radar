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

const TOOLTIP_STYLE = {
  backgroundColor: "#14141B",
  border: "1px solid rgba(255,255,255,0.14)",
  borderRadius: "14px",
  color: "#F8F8FA",
};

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
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="horizon" tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <YAxis tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.28)" />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
          <Legend wrapperStyle={{ color: "#A1A1B5", fontSize: "12px" }} />
          <Bar dataKey="Intervention" fill="#ECF59B" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Comparison" fill="#C8B6FF" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
