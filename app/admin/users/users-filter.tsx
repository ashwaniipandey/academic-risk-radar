"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import type { Role } from "@prisma/client";

const ROLES: Array<Role | ""> = ["", "STUDENT", "MENTOR", "TEACHER", "HOD", "ADMIN"];

export function UsersFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const [search, setSearch] = React.useState(params.get("search") ?? "");
  const [role, setRole] = React.useState(params.get("role") ?? "");
  const [status, setStatus] = React.useState(params.get("status") ?? "");

  function apply() {
    const p = new URLSearchParams();
    if (search) p.set("search", search);
    if (role) p.set("role", role);
    if (status) p.set("status", status);
    router.push(`${pathname}?${p.toString()}`);
  }

  function clear() {
    setSearch(""); setRole(""); setStatus("");
    router.push(pathname);
  }

  const hasFilters = search || role || status;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-48 space-y-1.5">
        <Label htmlFor="users-search" className="sr-only">Search</Label>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            id="users-search"
            placeholder="Search name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") apply(); }}
            className="pl-8"
          />
        </div>
      </div>

      <div className="min-w-36 space-y-1.5">
        <Label htmlFor="filter-role" className="sr-only">Role</Label>
        <select
          id="filter-role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All Roles</option>
          {ROLES.filter(Boolean).map((r) => (
            <option key={r} value={r as string}>{r}</option>
          ))}
        </select>
      </div>

      <div className="min-w-36 space-y-1.5">
        <Label htmlFor="filter-status" className="sr-only">Status</Label>
        <select
          id="filter-status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <Button onClick={apply} size="sm">Filter</Button>
      {hasFilters && (
        <Button onClick={clear} size="sm" variant="ghost">
          <X className="h-4 w-4" aria-hidden="true" /> Clear
        </Button>
      )}
    </div>
  );
}
