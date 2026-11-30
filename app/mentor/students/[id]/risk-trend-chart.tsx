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

export interface RiskTrendPoint {
  date: string;
  score: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#14141B",
  border: "1px solid rgba(255,255,255,0.14)",
  borderRadius: "14px",
  color: "#F8F8FA",
};

export function RiskTrendChart({ data }: { data: RiskTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        No risk score history recorded yet.
      </p>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#C8B6FF"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#C8B6FF", stroke: "#09090B", strokeWidth: 1.5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
