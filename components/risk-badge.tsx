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
      "border-risk-low/30 bg-risk-low/10 text-risk-low",
  },
  MEDIUM: {
    label: "Medium Risk",
    className:
      "border-risk-medium/30 bg-risk-medium/10 text-risk-medium",
  },
  HIGH: {
    label: "High Risk",
    className:
      "border-risk-high/30 bg-risk-high/10 text-risk-high",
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
