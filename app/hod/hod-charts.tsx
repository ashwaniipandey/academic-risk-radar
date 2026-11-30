"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface RiskDistributionItem {
  level: string;
  count: number;
  fill: string;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#14141B",
  border: "1px solid rgba(255,255,255,0.14)",
  borderRadius: "14px",
  color: "#F8F8FA",
};

export function RiskDistributionChart({
  high,
  medium,
  low,
}: {
  high: number;
  medium: number;
  low: number;
}) {
  const total = high + medium + low;
  if (total === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No risk scores recorded in this department yet.
      </p>
    );
  }

  const data: RiskDistributionItem[] = [
    { level: "High", count: high, fill: "#FF6B6B" },
    { level: "Medium", count: medium, fill: "#FBBF24" },
    { level: "Low", count: low, fill: "#4ADE80" },
  ];

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="level" tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.level} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export interface MonthlyHighPoint {
  month: string;
  highCount: number;
}

export function MonthlyHighTrendChart({ data }: { data: MonthlyHighPoint[] }) {
  if (data.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No monthly trend data available.
      </p>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#A1A1B5" }} stroke="rgba(255,255,255,0.12)" />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Line
            type="monotone"
            dataKey="highCount"
            name="High-risk students"
            stroke="#FF6B6B"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#FF6B6B", stroke: "#09090B", strokeWidth: 1.5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
