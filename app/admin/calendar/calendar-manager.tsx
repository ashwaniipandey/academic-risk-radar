"use client";

import * as React from "react";
import {
  createCalendarWindowAction,
  deleteCalendarWindowAction,
  updateCalendarWindowAction,
} from "@/app/admin/calendar/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface CalendarRow {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export function CalendarManager({ windows }: { windows: CalendarRow[] }) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function startEdit(w: CalendarRow) {
    setEditingId(w.id);
    setName(w.name);
    setStartDate(w.startDate);
    setEndDate(w.endDate);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setStartDate("");
    setEndDate("");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const res = editingId
      ? await updateCalendarWindowAction({
          id: editingId,
          name,
          startDate,
          endDate,
        })
      : await createCalendarWindowAction({ name, startDate, endDate });

    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    resetForm();
  }

  async function handleDelete(id: string) {
    setPending(true);
    setError(null);
    const res = await deleteCalendarWindowAction(id);
    setPending(false);
    if (!res.ok) setError(res.error);
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-base">
            {editingId ? "Edit Calendar Window" : "Add Academic Calendar Window"}
          </CardTitle>
          <CardDescription>
            Risk recalculation only runs inside these windows when at least one entry exists.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 sm:grid-cols-4 items-end"
          >
            <label className="space-y-1 text-xs">
              <span className="text-muted-foreground">Window Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Fall 2026"
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-muted-foreground">Start Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-muted-foreground">End Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={pending}>
                {editingId ? "Save" : "Add Window"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={resetForm}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
          {error && (
            <p role="alert" className="mt-3 text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardContent className="p-0">
          {windows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No academic calendar windows configured. Nightly risk recalculation will run every day until at least one window is added.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {windows.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium text-sm">{w.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {w.startDate}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {w.endDate}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => startEdit(w)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pending}
                        onClick={() => handleDelete(w.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
