"use client";

import * as React from "react";
import Link from "next/link";
import type { DataSource } from "@prisma/client";
import { Download, FileSpreadsheet, Loader2, Save, Upload } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DATA_SOURCES,
  IMPORT_FIELDS,
  MAX_IMPORT_FILE_BYTES,
  type DryRunPreview,
  type ImportType,
  type MappingTemplate,
} from "@/lib/import/types";
import { autoGuessMapping, parseCsvString, parseXlsxBuffer } from "@/lib/import/parse";
import {
  dryRunImportAction,
  executeImportAction,
  saveMappingTemplateAction,
} from "@/app/admin/import/actions";

const IMPORT_TYPES: Array<{ value: ImportType; label: string }> = [
  { value: "STUDENTS", label: "Students" },
  { value: "SUBJECTS", label: "Subjects" },
  { value: "ENROLLMENTS", label: "Enrollments" },
  { value: "ACADEMIC_RECORDS", label: "Academic Records" },
  { value: "OUTCOMES", label: "Student Outcomes" },
];

export function ImportWizard({
  initialTemplates,
}: {
  initialTemplates: MappingTemplate[];
}) {
  const [step, setStep] = React.useState<1 | 2 | 3 | 4 | 5>(1);
  const [importType, setImportType] = React.useState<ImportType>("STUDENTS");
  const [source, setSource] = React.useState<DataSource>("DEMO");
  const [fileName, setFileName] = React.useState("");
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [rows, setRows] = React.useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = React.useState<Record<string, string>>({});
  const [templates, setTemplates] = React.useState<MappingTemplate[]>(initialTemplates);
  const [templateName, setTemplateName] = React.useState("");
  const [preview, setPreview] = React.useState<DryRunPreview | null>(null);
  const [result, setResult] = React.useState<{
    jobId: string;
    importedCount: number;
    errorCount: number;
  } | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fields = IMPORT_FIELDS[importType];
  const typeTemplates = templates.filter((t) => t.type === importType);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setError("File exceeds maximum size of 10 MB.");
      return;
    }

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
      setError("Only .csv and .xlsx files are supported.");
      return;
    }

    setLoading(true);
    try {
      const parsed = lower.endsWith(".csv")
        ? parseCsvString(await file.text())
        : await parseXlsxBuffer(await file.arrayBuffer());

      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError("The uploaded file has no headers or data rows.");
        setLoading(false);
        return;
      }

      setFileName(file.name);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(autoGuessMapping(importType, parsed.headers));
      setStep(3);
    } catch {
      setError("Failed to parse file. Please check the file format.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveTemplate() {
    if (!templateName.trim()) {
      setError("Enter a template name before saving.");
      return;
    }
    setError(null);
    setLoading(true);
    const res = await saveMappingTemplateAction({
      name: templateName,
      type: importType,
      mapping,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setTemplates(res.data);
    setTemplateName("");
  }

  async function handleRunPreview() {
    setError(null);
    const missingRequired = fields.filter((f) => f.required && !mapping[f.key]);
    if (missingRequired.length > 0) {
      setError(
        `Map required columns: ${missingRequired.map((f) => f.label).join(", ")}`
      );
      return;
    }

    setLoading(true);
    const res = await dryRunImportAction({
      type: importType,
      rows,
      mapping,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPreview(res.data);
    setStep(4);
  }

  async function handleConfirmImport() {
    setError(null);
    setLoading(true);
    const res = await executeImportAction({
      type: importType,
      source,
      rows,
      mapping,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setResult(res.data);
    setStep(5);
  }

  function resetWizard() {
    setStep(1);
    setFileName("");
    setHeaders([]);
    setRows([]);
    setMapping({});
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="text-base">Data Import Wizard</CardTitle>
          <CardDescription>
            Step {step} of 5 · Import CSV or XLSX records into the portal.
          </CardDescription>
        </div>
        <Link
          href="/admin/import/jobs"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Import History
        </Link>
      </CardHeader>

      <CardContent className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="imp-type">Import Type</Label>
                <select
                  id="imp-type"
                  value={importType}
                  onChange={(e) => setImportType(e.target.value as ImportType)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                >
                  {IMPORT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="imp-source">Data Source</Label>
                <select
                  id="imp-source"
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
              <a
                href={`/api/admin/import/template?type=${importType}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download {importType} Sample CSV
              </a>
              <Button onClick={() => setStep(2)}>Next: Upload File</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-md border border-dashed border-border p-6 text-center space-y-3">
              <FileSpreadsheet className="h-8 w-8 mx-auto text-muted-foreground" aria-hidden="true" />
              <div>
                <Label htmlFor="imp-file" className="text-sm font-medium cursor-pointer">
                  Select a CSV or XLSX file (max 10 MB)
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Type: {importType} · Source: {source}
                </p>
              </div>
              <Input
                id="imp-file"
                type="file"
                accept=".csv,.xlsx"
                onChange={handleFileChange}
                disabled={loading}
                className="max-w-xs mx-auto"
              />
              {loading && (
                <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Parsing file...
                </p>
              )}
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)} disabled={loading}>
                Back
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                File: <strong className="text-foreground">{fileName}</strong> ({rows.length} rows)
              </p>

              {typeTemplates.length > 0 && (
                <div className="flex items-center gap-2">
                  <Label htmlFor="apply-tpl" className="text-xs">
                    Load Template:
                  </Label>
                  <select
                    id="apply-tpl"
                    defaultValue=""
                    onChange={(e) => {
                      const found = typeTemplates.find((t) => t.name === e.target.value);
                      if (found) setMapping(found.mapping);
                    }}
                    className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
                  >
                    <option value="">Choose saved…</option>
                    {typeTemplates.map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="rounded-md border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Target Field</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>File Column</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((f) => (
                    <TableRow key={f.key}>
                      <TableCell className="font-medium">{f.label}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {f.required ? "Required" : "Optional"}
                      </TableCell>
                      <TableCell>
                        <select
                          aria-label={`Map ${f.label}`}
                          value={mapping[f.key] ?? ""}
                          onChange={(e) =>
                            setMapping((prev) => ({ ...prev, [f.key]: e.target.value }))
                          }
                          className="h-8 w-full max-w-xs rounded-md border border-input bg-transparent px-2 text-sm"
                        >
                          <option value="">— Unmapped —</option>
                          {headers.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Input
                placeholder="Save mapping as template..."
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="max-w-xs h-8 text-sm"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveTemplate}
                disabled={loading}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                Save Template
              </Button>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)} disabled={loading}>
                Back
              </Button>
              <Button onClick={handleRunPreview} disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Dry-Run Preview
              </Button>
            </div>
          </div>
        )}

        {step === 4 && preview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatBox label="Total Rows" value={preview.totalRows} />
              <StatBox label="New" value={preview.newCount} tone="green" />
              <StatBox label="Updated" value={preview.updatedCount} tone="indigo" />
              <StatBox label="Invalid (Skipped)" value={preview.invalidCount} tone="red" />
            </div>

            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Row</TableHead>
                    <TableHead>Status</TableHead>
                    {fields.map((f) => (
                      <TableHead key={f.key}>{f.label}</TableHead>
                    ))}
                    <TableHead>Note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.previewRows.map((r) => (
                    <TableRow key={r.rowNumber}>
                      <TableCell className="font-mono text-xs">{r.rowNumber}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            r.status === "NEW"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : r.status === "UPDATE"
                                ? "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                                : "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
                          }
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                      {fields.map((f) => (
                        <TableCell key={f.key} className="text-xs">
                          {r.data[f.key] || "—"}
                        </TableCell>
                      ))}
                      <TableCell className="text-xs text-destructive">
                        {r.error ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {preview.errors.length > 0 && (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 space-y-1 max-h-40 overflow-y-auto">
                <p className="font-semibold">
                  Validation errors ({preview.errors.length} row(s) will be skipped):
                </p>
                {preview.errors.slice(0, 20).map((err, i) => (
                  <p key={i}>
                    Row {err.row}: {err.reason}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(3)} disabled={loading}>
                Back
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={loading || preview.newCount + preview.updatedCount === 0}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4" aria-hidden="true" />
                )}
                {loading ? "Importing..." : "Confirm Import"}
              </Button>
            </div>
          </div>
        )}

        {step === 5 && result && (
          <div className="space-y-4">
            <div className="rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 space-y-1">
              <p className="font-semibold">Import completed.</p>
              <p>
                Imported / updated: <strong>{result.importedCount}</strong> · Skipped errors:{" "}
                <strong>{result.errorCount}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/admin/import/jobs/${result.jobId}`}
                className={buttonVariants()}
              >
                View Import Job
              </Link>
              <Button variant="outline" onClick={resetWizard}>
                Start Another Import
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatBox({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "green" | "indigo" | "red";
}) {
  const color =
    tone === "green"
      ? "text-emerald-700 dark:text-emerald-300"
      : tone === "indigo"
        ? "text-indigo-700 dark:text-indigo-300"
        : tone === "red"
          ? "text-red-700 dark:text-red-300"
          : "text-foreground";
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
