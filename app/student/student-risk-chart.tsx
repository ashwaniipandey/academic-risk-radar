"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface StudentRiskPoint {
  date: string;
  score: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#14141B",
  border: "1px solid rgba(255,255,255,0.14)",
  borderRadius: "14px",
  color: "#F8F8FA",
};

export function StudentRiskChart({ data }: { data: StudentRiskPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No progress history yet — check back after your first risk calculation.
      </p>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(v) => [
              typeof v === "number" ? v.toFixed(1) : String(v ?? ""),
              "Risk Score",
            ]}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#ECF59B"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#ECF59B", stroke: "#09090B", strokeWidth: 1.5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
