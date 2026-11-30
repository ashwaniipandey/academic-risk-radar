import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export const RISK_CONFIG: Record<
  RiskLevel,
  { label: string; className: string }
> = {
  LOW: {
    label: "Low Risk",
    className:
      "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  },
  MEDIUM: {
    label: "Medium Risk",
    className:
      "border-amber-400/30 bg-amber-400/15 text-amber-300",
  },
  HIGH: {
    label: "High Risk",
    className:
      "border-rose-400/30 bg-rose-500/15 text-rose-300",
  },
};

export interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
}

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const config = RISK_CONFIG[level];
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", config.className, className)}
    >
      {config.label}
    </Badge>
  );
}
