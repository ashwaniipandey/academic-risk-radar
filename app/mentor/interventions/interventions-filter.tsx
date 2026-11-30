"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INTERVENTION_TYPES } from "@/lib/mentor/interventions";

export function InterventionsFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [status, setStatus] = React.useState(params.get("status") ?? "");
  const [type, setType] = React.useState(params.get("type") ?? "");
  const [outcome, setOutcome] = React.useState(params.get("outcome") ?? "");

  function apply() {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (type) p.set("type", type);
    if (outcome) p.set("outcome", outcome);
    router.push(`${pathname}?${p.toString()}`);
  }

  function clear() {
    setStatus("");
    setType("");
    setOutcome("");
    router.push(pathname);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        aria-label="Filter by status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
      >
        <option value="">All Statuses</option>
        <option value="OPEN">OPEN</option>
        <option value="IN_PROGRESS">IN_PROGRESS</option>
        <option value="RESOLVED">RESOLVED</option>
      </select>

      <select
        aria-label="Filter by type"
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
      >
        <option value="">All Types</option>
        {INTERVENTION_TYPES.map((t) => (
          <option key={t} value={t}>
            {t.replace(/_/g, " ")}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by outcome"
        value={outcome}
        onChange={(e) => setOutcome(e.target.value)}
        className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
      >
        <option value="">All Outcomes</option>
        <option value="IMPROVED">IMPROVED</option>
        <option value="NO_CHANGE">NO_CHANGE</option>
        <option value="ESCALATED">ESCALATED</option>
      </select>

      <Button size="sm" onClick={apply}>
        Filter
      </Button>
      {(status || type || outcome) && (
        <Button size="sm" variant="ghost" onClick={clear}>
          <X className="h-4 w-4" aria-hidden="true" />
          Clear
        </Button>
      )}
    </div>
  );
}
