"use client";

import * as React from "react";
import type { DataSource } from "@prisma/client";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DATA_SOURCES } from "@/lib/import/types";
import { deleteBySourceAction } from "@/app/admin/import/actions";

export function DeleteSourceCard() {
  const [source, setSource] = React.useState<DataSource>("DEMO");
  const [confirmation, setConfirmation] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [deletedCounts, setDeletedCounts] = React.useState<{
    academicRecords: number;
    enrollments: number;
    subjects: number;
    users: number;
    importJobs: number;
  } | null>(null);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDeletedCounts(null);
    setLoading(true);
    const res = await deleteBySourceAction({ source, confirmation });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDeletedCounts(res.data);
    setConfirmation("");
  }

  return (
    <Card className="shadow-none border-red-200 dark:border-red-900/60">
      <CardHeader>
        <CardTitle className="text-base text-destructive">
          Delete Data by Source
        </CardTitle>
        <CardDescription>
          Permanently removes all academic records, enrollments, subjects, non-admin
          users, and import jobs tagged with the selected source. ADMIN users are
          never deleted.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleDelete} className="space-y-4">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {deletedCounts && (
            <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              Deleted: {deletedCounts.academicRecords} academic records,{" "}
              {deletedCounts.enrollments} enrollments, {deletedCounts.subjects}{" "}
              subjects, {deletedCounts.users} users, {deletedCounts.importJobs}{" "}
              import jobs.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="del-source">Source</Label>
              <select
                id="del-source"
                value={source}
                onChange={(e) => setSource(e.target.value as DataSource)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                {DATA_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="del-confirm">
                Type <strong>{source}</strong> to confirm
              </Label>
              <Input
                id="del-confirm"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder={source}
                disabled={loading}
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="destructive"
            size="sm"
            disabled={loading || confirmation.trim() !== source}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
            Delete {source} Data
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
