"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MentorStudentsFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [search, setSearch] = React.useState(params.get("search") ?? "");
  const [riskLevel, setRiskLevel] = React.useState(
    params.get("riskLevel") ?? ""
  );

  function apply() {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (riskLevel) p.set("riskLevel", riskLevel);
    router.push(`${pathname}?${p.toString()}`);
  }

  function clear() {
    setSearch("");
    setRiskLevel("");
    router.push(pathname);
  }

  const hasFilters = Boolean(search || riskLevel);

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-48 space-y-1.5">
        <Label htmlFor="ms-search" className="sr-only">
          Search students
        </Label>
        <div className="relative">
          <Search
            className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="ms-search"
            placeholder="Search student name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") apply();
            }}
            className="pl-8"
          />
        </div>
      </div>

      <div className="min-w-40 space-y-1.5">
        <Label htmlFor="ms-risk" className="sr-only">
          Risk Level
        </Label>
        <select
          id="ms-risk"
          value={riskLevel}
          onChange={(e) => setRiskLevel(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
        >
          <option value="">All Risk Levels</option>
          <option value="HIGH">High Risk</option>
          <option value="MEDIUM">Medium Risk</option>
          <option value="LOW">Low Risk</option>
        </select>
      </div>

      <Button onClick={apply} size="sm">
        Filter
      </Button>
      {hasFilters && (
        <Button onClick={clear} size="sm" variant="ghost">
          <X className="h-4 w-4" aria-hidden="true" />
          Clear
        </Button>
      )}
    </div>
  );
}
