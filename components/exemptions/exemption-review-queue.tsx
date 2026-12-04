"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileCheck2,
  XCircle,
} from "lucide-react";
import type { ExemptionStatus, ExemptionType } from "@prisma/client";
import type { ExemptionItem, ReviewExemptionInput } from "@/lib/exemptions";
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

const TYPE_LABELS: Record<ExemptionType, string> = {
  MEDICAL: "Medical Leave",
  SPORTS_OD: "Sports OD",
  HACKATHON_OD: "Hackathon / Tech Fest",
  COLLEGE_EVENT: "College Event",
  OTHER: "Other OD",
};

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

export function ExemptionReviewQueue({
  items,
  metrics,
  studentProfilePrefix,
  onReviewAction,
}: {
  items: ExemptionItem[];
  metrics: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    lecturesCompensated: number;
  };
  studentProfilePrefix: "/teacher/students" | "/hod/students";
  onReviewAction: (
    input: ReviewExemptionInput
  ) => Promise<{ ok: true; id: string } | { ok: false; error: string }>;
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<"ALL" | ExemptionStatus>("ALL");
  const [selected, setSelected] = React.useState<ExemptionItem | null>(null);
  const [remarks, setRemarks] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [toastMsg, setToastMsg] = React.useState("");

  const filtered = React.useMemo(() => {
    if (filter === "ALL") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  function openReviewModal(item: ExemptionItem) {
    setSelected(item);
    setRemarks(item.reviewRemarks ?? "");
    setErrorMsg("");
  }

  async function submitDecision(decision: "APPROVE" | "REJECT") {
    if (!selected) return;
    setErrorMsg("");
    setSubmitting(true);

    try {
      const res = await onReviewAction({
        exemptionId: selected.id,
        decision,
        remarks,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      setToastMsg(
        `Exemption ${decision === "APPROVE" ? "approved" : "rejected"} for ${
          selected.studentName
        }.`
      );
      setSelected(null);
      router.refresh();
    } catch {
      setErrorMsg("Failed to save review decision.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Total Applications
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-white">
              {metrics.total}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Pending Verification
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#ECF59B]">
              {metrics.pending}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Approved Exemptions
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#86EFAC]">
              {metrics.approved}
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

      {toastMsg && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toastMsg}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg("")}
            className="text-white/60 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Queue Card */}
      <Card className="border-white/10 bg-[#111116]">
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base text-white">
              OD &amp; Medical Exemption Verification Queue
            </CardTitle>
            <CardDescription className="text-white/55">
              Inspect submitted medical slips or OD certificates and approve or
              reject lecture compensation.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map(
              (statusKey) => (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setFilter(statusKey)}
                  className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium transition ${
                    filter === statusKey
                      ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                      : "border-white/15 bg-[#09090B] text-white/75 hover:border-white/30"
                  }`}
                >
                  {statusKey}
                </button>
              )
            )}
          </div>
        </CardHeader>

        <CardContent className="overflow-x-auto p-0">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/50">
              No exemption applications matching filter &ldquo;{filter}&rdquo;.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-white/10 hover:bg-transparent">
                  <TableHead className="text-[11px] text-white/55">
                    Student &amp; Reg No
                  </TableHead>
                  <TableHead className="text-[11px] text-white/55">
                    Type
                  </TableHead>
                  <TableHead className="text-[11px] text-white/55">
                    Date Range
                  </TableHead>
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
                  <TableHead className="text-right text-[11px] text-white/55">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow
                    key={item.id}
                    className="border-white/10 hover:bg-white/[0.02]"
                  >
                    <TableCell>
                      <Link
                        href={`${studentProfilePrefix}/${item.studentId}`}
                        className="font-medium text-white hover:text-[#ECF59B] hover:underline"
                      >
                        {item.studentName}
                      </Link>
                      <div className="font-mono text-[11px] text-white/45">
                        {item.regNo ?? item.studentEmail}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-white/20 bg-white/5 text-[10px] text-white/85"
                      >
                        {TYPE_LABELS[item.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-[11px] text-white/75">
                      {formatDateShort(item.startDate)} –{" "}
                      {formatDateShort(item.endDate)}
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
                          onClick={() => openReviewModal(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#ECF59B] hover:bg-white/10"
                        >
                          <Eye className="h-3 w-3" />
                          Proof
                        </button>
                      ) : (
                        <span className="text-[11px] text-white/35">
                          No file
                        </span>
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
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() => openReviewModal(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECF59B]/35 bg-[#ECF59B]/10 px-3 py-1.5 text-[11px] font-semibold text-[#ECF59B] hover:bg-[#ECF59B]/20"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        {item.status === "PENDING" ? "Review" : "Update"}
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Review Modal */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-w-2xl border-white/15 bg-[#111116] text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Verify Exemption Proof &amp; Decision
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {selected
                ? `${selected.studentName} (${
                    selected.regNo ?? selected.studentEmail
                  }) · ${TYPE_LABELS[selected.type]} · ${
                    selected.missedLecturesCount
                  } lecture(s)`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {selected && (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-white/45">Subject Scope: </span>
                  <span className="font-mono font-semibold text-white">
                    {selected.subjectCode === "ALL"
                      ? "All / Full Day"
                      : selected.subjectCode}
                  </span>
                </div>
                <div>
                  <span className="text-white/45">Dates: </span>
                  <span className="font-mono text-white">
                    {formatDateShort(selected.startDate)} –{" "}
                    {formatDateShort(selected.endDate)}
                  </span>
                </div>
                <div>
                  <span className="text-white/45">Missed Count: </span>
                  <span className="font-mono font-semibold text-[#ECF59B]">
                    {selected.missedLecturesCount}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs text-white/80">
                <p className="mb-1 text-[11px] font-semibold text-white/55">
                  Student Statement
                </p>
                <p>{selected.reason}</p>
              </div>

              {selected.documentUrl ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-white/75">
                    Submitted Proof Document
                  </p>
                  {selected.documentUrl.startsWith("data:image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.documentUrl}
                      alt="Uploaded OD/Medical Proof"
                      className="max-h-72 w-full rounded-lg border border-white/10 bg-[#09090B] object-contain"
                    />
                  ) : selected.documentUrl.startsWith("data:application/pdf") ? (
                    <iframe
                      src={selected.documentUrl}
                      title="Uploaded PDF Certificate"
                      className="h-72 w-full rounded-lg border border-white/10 bg-[#09090B]"
                    />
                  ) : (
                    <a
                      href={selected.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#ECF59B] underline"
                    >
                      Open External Document Proof
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-white/15 bg-[#09090B] p-4 text-center text-xs text-white/45">
                  No digital certificate / proof document attached to this
                  request.
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/80">
                  Mandatory Review Remarks
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter verification outcome (e.g., Verified original medical certificate / Approved for hackathon representation)..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#ECF59B] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitDecision("REJECT")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF8C73]/40 bg-[#FF8C73]/15 px-4 py-2 text-xs font-semibold text-[#FF8C73] hover:bg-[#FF8C73]/25 disabled:opacity-50"
                >
                  <XCircle className="h-4 w-4" />
                  Reject Exemption
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitDecision("APPROVE")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Exemption
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
