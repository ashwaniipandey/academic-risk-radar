"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  PlusCircle,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { ExemptionStatus, ExemptionType } from "@prisma/client";
import { applyExemption } from "@/app/student/actions";
import type { ExemptionItem } from "@/lib/exemptions";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const TYPE_OPTIONS: Array<{ value: ExemptionType; label: string }> = [
  { value: "MEDICAL", label: "Medical Leave" },
  { value: "SPORTS_OD", label: "Sports OD" },
  { value: "HACKATHON_OD", label: "Hackathon / Tech Fest" },
  { value: "COLLEGE_EVENT", label: "College Event" },
  { value: "OTHER", label: "Other OD" },
];

const TYPE_LABELS: Record<ExemptionType, string> = {
  MEDICAL: "Medical Leave",
  SPORTS_OD: "Sports OD",
  HACKATHON_OD: "Hackathon / Tech Fest",
  COLLEGE_EVENT: "College Event",
  OTHER: "Other OD",
};

function typeBadgeClass(type: ExemptionType): string {
  switch (type) {
    case "MEDICAL":
      return "border-[#FFD6EE]/40 bg-[#FFD6EE]/10 text-[#FFD6EE]";
    case "SPORTS_OD":
      return "border-[#86EFAC]/40 bg-[#86EFAC]/10 text-[#86EFAC]";
    case "HACKATHON_OD":
      return "border-[#C8B6FF]/40 bg-[#C8B6FF]/10 text-[#C8B6FF]";
    case "COLLEGE_EVENT":
      return "border-[#FDE68A]/40 bg-[#FDE68A]/10 text-[#FDE68A]";
    default:
      return "border-white/20 bg-white/5 text-white/80";
  }
}

function statusBadgeClass(status: ExemptionStatus): string {
  switch (status) {
    case "APPROVED":
      return "border-emerald-400/40 bg-emerald-500/15 text-emerald-300";
    case "REJECTED":
      return "border-[#FF8C73]/40 bg-[#FF8C73]/15 text-[#FF8C73]";
    case "PENDING":
      return "border-[#ECF59B]/40 bg-[#ECF59B]/15 text-[#ECF59B]";
  }
}

function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function StudentExemptionsClient({
  items,
  subjects,
  metrics,
  attendanceComparison,
}: {
  items: ExemptionItem[];
  subjects: Array<{ code: string; name: string }>;
  metrics: {
    totalApplied: number;
    approvedCount: number;
    pendingCount: number;
    lecturesCompensated: number;
  };
  attendanceComparison: {
    rawHeld: number;
    rawAttended: number;
    rawPct: number;
    compensatedLectures: number;
    effectiveAttended: number;
    compensatedPct: number;
  };
}) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  const [type, setType] = React.useState<ExemptionType>("MEDICAL");
  const [subjectCode, setSubjectCode] = React.useState<string>("ALL");
  const [startDate, setStartDate] = React.useState<string>(today);
  const [endDate, setEndDate] = React.useState<string>(today);
  const [missedLecturesCount, setMissedLecturesCount] = React.useState<string>("2");
  const [reason, setReason] = React.useState<string>("");
  const [documentUrl, setDocumentUrl] = React.useState<string>("");
  const [fileName, setFileName] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");
  const [previewDoc, setPreviewDoc] = React.useState<ExemptionItem | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMsg("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1_200_000) {
      setErrorMsg("Proof document must be smaller than 1.2 MB.");
      e.target.value = "";
      return;
    }

    const allowed = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
      "application/pdf",
    ];
    if (!allowed.includes(file.type)) {
      setErrorMsg("Upload a PNG, JPG, WEBP image or PDF document.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDocumentUrl(reader.result);
        setFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      const res = await applyExemption({
        type,
        subjectCode,
        startDate,
        endDate,
        missedLecturesCount: Number(missedLecturesCount),
        reason,
        documentUrl: documentUrl.trim() || null,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      setSuccessMsg(
        "Exemption application submitted to your Department HOD & Subject Faculty."
      );
      setReason("");
      setDocumentUrl("");
      setFileName("");
      setMissedLecturesCount("2");
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting exemption request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Bento Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">Total Applied</CardDescription>
            <CardTitle className="font-mono text-2xl text-white">
              {metrics.totalApplied}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Approved Exemptions
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#86EFAC]">
              {metrics.approvedCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Pending Reviews
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#ECF59B]">
              {metrics.pendingCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Lectures Compensated
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#C8B6FF]">
              +{metrics.lecturesCompensated}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Attendance Compensation Impact Banner */}
      <Card className="border-[#ECF59B]/20 bg-[#111116]">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECF59B]/30 bg-[#ECF59B]/10 text-[#ECF59B]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Attendance Engine Compensation Status
              </p>
              <p className="text-xs text-white/60">
                Approved OD &amp; Medical exemptions credit missed lectures toward
                your effective attendance aggregate.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-2">
              <span className="text-white/50">Raw Attendance: </span>
              <span className="font-mono font-semibold text-white">
                {attendanceComparison.rawPct.toFixed(1)}%
              </span>
              <span className="ml-1.5 font-mono text-white/40">
                ({attendanceComparison.rawAttended}/{attendanceComparison.rawHeld})
              </span>
            </div>
            <div className="rounded-lg border border-[#86EFAC]/30 bg-[#86EFAC]/10 px-3 py-2">
              <span className="text-[#86EFAC]/80">With Approved OD: </span>
              <span className="font-mono font-bold text-[#86EFAC]">
                {attendanceComparison.compensatedPct.toFixed(1)}%
              </span>
              <span className="ml-1.5 font-mono text-[#86EFAC]/75">
                ({attendanceComparison.effectiveAttended}/
                {attendanceComparison.rawHeld})
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Split: Application Form + History Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Apply for OD / Medical Exemption Form */}
        <Card className="border-white/10 bg-[#111116] lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <PlusCircle className="h-4 w-4 text-[#ECF59B]" />
              Apply for OD / Medical Exemption
            </CardTitle>
            <CardDescription className="text-white/55">
              Submit medical certificates, hackathon letters, or university sports
              OD slips for verification.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Exemption Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as ExemptionType)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  >
                    {TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Subject Scope
                  </label>
                  <select
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  >
                    <option value="ALL">All Subjects / Full Day</option>
                    {subjects.map((sub) => (
                      <option key={sub.code} value={sub.code}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Missed Lectures
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={60}
                    value={missedLecturesCount}
                    onChange={(e) => setMissedLecturesCount(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/75">
                  Reason / Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe the event, tournament, or medical condition along with supporting reference ID..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#ECF59B] focus:outline-none"
                />
              </div>

              <div className="space-y-2 rounded-lg border border-dashed border-white/15 bg-[#09090B] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-white/80">
                    <Upload className="h-3.5 w-3.5 text-[#ECF59B]" />
                    Proof Document (Image / PDF)
                  </span>
                  {fileName && (
                    <Badge
                      variant="outline"
                      className="border-emerald-400/35 bg-emerald-500/10 text-[10px] text-emerald-300"
                    >
                      {fileName}
                    </Badge>
                  )}
                </div>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="block w-full text-[11px] text-white/65 file:mr-3 file:rounded-md file:border file:border-white/15 file:bg-[#111116] file:px-2.5 file:py-1 file:text-[11px] file:font-medium file:text-[#ECF59B] hover:file:bg-white/10"
                />

                <input
                  type="url"
                  value={documentUrl.startsWith("data:") ? "" : documentUrl}
                  onChange={(e) => {
                    setFileName("");
                    setDocumentUrl(e.target.value);
                  }}
                  placeholder="Or paste verification link (https://...)"
                  className="w-full rounded-md border border-white/10 bg-[#111116] px-2.5 py-1.5 text-[11px] text-white placeholder:text-white/30 focus:border-[#ECF59B] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ECF59B] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition hover:bg-[#ECF59B]/90 disabled:opacity-50"
              >
                <FileCheck2 className="h-4 w-4" />
                {submitting ? "Submitting Request..." : "Submit Exemption Request"}
              </button>
            </form>
          </CardContent>
        </Card>

        {/* My Exemption Applications History Table */}
        <Card className="border-white/10 bg-[#111116] lg:col-span-7">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base text-white">
              <FileText className="h-4 w-4 text-[#C8B6FF]" />
              My Exemption Applications
            </CardTitle>
            <CardDescription className="text-white/55">
              Live audit trail of submitted OD &amp; Medical leave proofs and
              faculty remarks.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                <Clock className="h-8 w-8 text-white/25" />
                <p className="text-sm font-medium text-white/75">
                  No OD or Medical exemption requests submitted yet
                </p>
                <p className="max-w-sm text-xs text-white/45">
                  Use the application form to upload medical certificates or
                  university OD slips whenever you represent the institution.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-[11px] text-white/55">
                      Applied Date
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">Type</TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Subject
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Missed
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Proof
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Status
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Reviewer Remarks
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow
                      key={item.id}
                      className="border-white/10 hover:bg-white/[0.02]"
                    >
                      <TableCell className="whitespace-nowrap text-xs text-white/80">
                        <div>{formatDateShort(item.createdAt)}</div>
                        <div className="font-mono text-[10px] text-white/40">
                          {formatDateShort(item.startDate)} –{" "}
                          {formatDateShort(item.endDate)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${typeBadgeClass(item.type)}`}
                        >
                          {TYPE_LABELS[item.type]}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-white">
                        {item.subjectCode === "ALL"
                          ? "All / Full Day"
                          : item.subjectCode}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white">
                        {item.missedLecturesCount}
                      </TableCell>
                      <TableCell>
                        {item.documentUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-[#ECF59B] hover:bg-white/10"
                          >
                            View Proof
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="text-[11px] text-white/35">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`font-mono text-[10px] ${statusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] text-xs text-white/65">
                        {item.reviewRemarks ? (
                          <div>
                            <p className="line-clamp-2">{item.reviewRemarks}</p>
                            {item.reviewerName && (
                              <span className="text-[10px] text-white/40">
                                — {item.reviewerName} ({item.reviewerRole})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-white/35">Awaiting review</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Proof Preview Modal */}
      <Dialog
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      >
        <DialogContent className="max-w-2xl border-white/15 bg-[#111116] text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Supporting Document Proof
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {previewDoc ? `${TYPE_LABELS[previewDoc.type]} · ${previewDoc.subjectCode}` : ""}
            </DialogDescription>
          </DialogHeader>

          {previewDoc?.documentUrl && (
            <div className="space-y-3">
              {previewDoc.documentUrl.startsWith("data:image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDoc.documentUrl}
                  alt="Exemption Proof"
                  className="max-h-[60vh] w-full rounded-lg border border-white/10 bg-[#09090B] object-contain"
                />
              ) : previewDoc.documentUrl.startsWith("data:application/pdf") ? (
                <iframe
                  src={previewDoc.documentUrl}
                  title="PDF Proof"
                  className="h-[60vh] w-full rounded-lg border border-white/10 bg-[#09090B]"
                />
              ) : (
                <div className="rounded-lg border border-white/10 bg-[#09090B] p-4 text-xs">
                  <p className="mb-2 text-white/60">External document URL:</p>
                  <a
                    href={previewDoc.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#ECF59B] underline"
                  >
                    {previewDoc.documentUrl}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-white/75">
                <span className="font-semibold text-white">Reason: </span>
                {previewDoc.reason}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
