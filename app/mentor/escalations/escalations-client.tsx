"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  MessageSquare,
  PhoneCall,
} from "lucide-react";
import type { ParentCallOutcome, RiskLevel } from "@prisma/client";
import { generateParentLink, logParentCall } from "@/app/mentor/actions";
import type {
  MentorCallLogEntry,
  MentorEscalationRow,
} from "@/lib/parent-escalation";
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

const CALL_OUTCOME_OPTIONS: Array<{ value: ParentCallOutcome; label: string }> =
  [
    { value: "CONNECTED_INFORMED", label: "Connected & Informed" },
    { value: "MEETING_AGREED", label: "Meeting Agreed" },
    { value: "CALL_UNANSWERED", label: "Call Unanswered" },
    { value: "NUMBER_INVALID", label: "Number Invalid / Unreachable" },
    { value: "PARENT_DISPUTED", label: "Parent Disputed / Clarifying" },
  ];

const CALL_OUTCOME_LABELS: Record<ParentCallOutcome, string> = {
  CONNECTED_INFORMED: "Connected & Informed",
  CALL_UNANSWERED: "Call Unanswered",
  NUMBER_INVALID: "Number Invalid",
  MEETING_AGREED: "Meeting Agreed",
  PARENT_DISPUTED: "Parent Disputed",
};

function sanitizePhoneClient(phone?: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildClientWhatsAppText(params: {
  language: "EN" | "HI";
  studentName: string;
  regNo: string;
  department: string;
  attendancePct: number;
  activeBacklogs: number;
  parentLink: string;
  mentorName: string;
}): string {
  const dept = params.department || "Computer Science";
  const pct = params.attendancePct.toFixed(1);
  if (params.language === "HI") {
    return `प्रिय अभिभावक, यह आपके पाल्य ${params.studentName} (पंजीकरण: ${params.regNo}, विभाग: ${dept}) के संबंध में आधिकारिक शैक्षणिक सूचना है। वर्तमान उपस्थिति: ${pct}%, सक्रिय बैकलॉग: ${params.activeBacklogs}। कृपया सत्यापित शैक्षणिक रिपोर्ट यहाँ देखें: ${params.parentLink} । - संकाय मेंटर: ${params.mentorName}`;
  }
  return `Dear Parent/Guardian, This is an official academic update regarding your ward ${params.studentName} (Reg: ${params.regNo}) from the Department of ${dept}. Current Attendance: ${pct}%, Active Backlogs: ${params.activeBacklogs}. Please review the verified academic report here: ${params.parentLink}. - Faculty Mentor: ${params.mentorName}`;
}

function riskBadgeClass(level: RiskLevel | null): string {
  switch (level) {
    case "HIGH":
      return "border-[#FF6B6B]/40 bg-[#FF6B6B]/15 text-[#FF6B6B]";
    case "MEDIUM":
      return "border-[#FBBF24]/40 bg-[#FBBF24]/15 text-[#FBBF24]";
    case "LOW":
      return "border-[#4ADE80]/40 bg-[#4ADE80]/15 text-[#4ADE80]";
    default:
      return "border-white/15 bg-white/5 text-white/60";
  }
}

function formatDateShort(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function MentorEscalationsClient({
  mentorName,
  metrics,
  rows: initialRows,
  callLogs,
}: {
  mentorName: string;
  metrics: {
    menteesAtRisk: number;
    activeLinksCount: number;
    callsThisMonth: number;
  };
  rows: MentorEscalationRow[];
  callLogs: MentorCallLogEntry[];
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"MENTEES" | "CALL_LOGS">("MENTEES");
  const [rows, setRows] = React.useState(initialRows);
  const [toastMsg, setToastMsg] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState("");
  const [busyStudentId, setBusyStudentId] = React.useState<string | null>(null);

  // WhatsApp Modal state
  const [waTarget, setWaTarget] = React.useState<MentorEscalationRow | null>(
    null
  );
  const [waLang, setWaLang] = React.useState<"EN" | "HI">("EN");
  const [waPhone, setWaPhone] = React.useState("");
  const [waLink, setWaLink] = React.useState("");

  // Call Log Modal state
  const [callTarget, setCallTarget] =
    React.useState<MentorEscalationRow | null>(null);
  const [callOutcome, setCallOutcome] =
    React.useState<ParentCallOutcome>("CONNECTED_INFORMED");
  const [guardianName, setGuardianName] = React.useState("");
  const [guardianPhone, setGuardianPhone] = React.useState("");
  const [callRemarks, setCallRemarks] = React.useState("");
  const [submittingCall, setSubmittingCall] = React.useState(false);

  React.useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);

  function fullParentUrl(token: string): string {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/parent/${token}`;
    }
    return `/parent/${token}`;
  }

  async function handleCopyOrGenerateLink(row: MentorEscalationRow) {
    setErrorMsg("");
    setBusyStudentId(row.studentId);
    try {
      let token = row.activeToken;
      if (!token) {
        const res = await generateParentLink(row.studentId);
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        token = res.token;
        setRows((prev) =>
          prev.map((item) =>
            item.studentId === row.studentId
              ? {
                  ...item,
                  activeToken: res.token,
                  tokenExpiresAt: res.expiresAt,
                }
              : item
          )
        );
      }

      const url = fullParentUrl(token);
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
      setToastMsg(`Copied tamper-proof guardian report link for ${row.studentName}.`);
      router.refresh();
    } catch {
      setErrorMsg("Could not generate or copy guardian link.");
    } finally {
      setBusyStudentId(null);
    }
  }

  async function openWhatsAppModal(row: MentorEscalationRow) {
    setErrorMsg("");
    let token = row.activeToken;

    if (!token) {
      setBusyStudentId(row.studentId);
      try {
        const res = await generateParentLink(row.studentId);
        if (!res.ok) {
          setErrorMsg(res.error);
          return;
        }
        token = res.token;
        setRows((prev) =>
          prev.map((item) =>
            item.studentId === row.studentId
              ? {
                  ...item,
                  activeToken: res.token,
                  tokenExpiresAt: res.expiresAt,
                }
              : item
          )
        );
      } finally {
        setBusyStudentId(null);
      }
    }

    setWaTarget({ ...row, activeToken: token });
    setWaPhone(row.guardianPhone ?? "");
    setWaLink(fullParentUrl(token));
    setWaLang("EN");
  }

  const waMessage = React.useMemo(() => {
    if (!waTarget) return "";
    return buildClientWhatsAppText({
      language: waLang,
      studentName: waTarget.studentName,
      regNo: waTarget.regNo ?? "N/A",
      department: waTarget.department ?? "Computer Science",
      attendancePct: waTarget.overallAttendancePct,
      activeBacklogs: waTarget.activeBacklogs,
      parentLink: waLink,
      mentorName,
    });
  }, [waTarget, waLang, waLink, mentorName]);

  const waHref = React.useMemo(() => {
    const cleanPhone = sanitizePhoneClient(waPhone);
    const encoded = encodeURIComponent(waMessage);
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  }, [waPhone, waMessage]);

  async function copyWhatsAppMessage() {
    if (!waMessage) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(waMessage);
      setToastMsg("WhatsApp advisory message copied to clipboard.");
    }
  }

  function openCallLogModal(row: MentorEscalationRow) {
    setCallTarget(row);
    setCallOutcome("CONNECTED_INFORMED");
    setGuardianName(row.guardianName ?? "");
    setGuardianPhone(row.guardianPhone ?? "");
    setCallRemarks("");
    setErrorMsg("");
  }

  async function submitCallLog(e: React.FormEvent) {
    e.preventDefault();
    if (!callTarget) return;
    setErrorMsg("");
    setSubmittingCall(true);

    try {
      const res = await logParentCall({
        studentId: callTarget.studentId,
        callOutcome,
        guardianName: guardianName.trim() || null,
        guardianPhone: guardianPhone.trim() || null,
        remarks: callRemarks,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }

      setToastMsg(`Logged parent outreach call for ${callTarget.studentName}.`);
      setCallTarget(null);
      router.refresh();
    } catch {
      setErrorMsg("Failed to save parent call log.");
    } finally {
      setSubmittingCall(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Bento Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Total Mentees at Risk
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#FF8C73]">
              {metrics.menteesAtRisk}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Escalation Links Active
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#ECF59B]">
              {metrics.activeLinksCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-2">
            <CardDescription className="text-white/55">
              Parent Calls Logged This Month
            </CardDescription>
            <CardTitle className="font-mono text-2xl text-[#86EFAC]">
              {metrics.callsThisMonth}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {toastMsg && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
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

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("MENTEES")}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              tab === "MENTEES"
                ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                : "border-white/15 bg-[#111116] text-white/75 hover:border-white/30"
            }`}
          >
            Mentee Escalation Queue ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("CALL_LOGS")}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              tab === "CALL_LOGS"
                ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                : "border-white/15 bg-[#11116] text-white/75 hover:border-white/30"
            }`}
          >
            Recent Parent Call Logs ({callLogs.length})
          </button>
        </div>
      </div>

      {tab === "MENTEES" ? (
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              Assigned Mentee Escalation &amp; Guardian Dispatch Desk
            </CardTitle>
            <CardDescription className="text-white/55">
              Generate tamper-proof guardian advisory URLs, dispatch WhatsApp
              notices, and maintain an immutable call log trail.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {rows.length === 0 ? (
              <div className="py-12 text-center text-xs text-white/50">
                No active mentees are currently assigned to your mentor profile.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-[11px] text-white/55">
                      Mentee &amp; Reg No
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Risk Band
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Attendance
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Active Backlogs
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Last Parent Contact
                    </TableHead>
                    <TableHead className="text-right text-[11px] text-white/55">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.studentId}
                      className="border-white/10 hover:bg-white/[0.02]"
                    >
                      <TableCell>
                        <Link
                          href={`/mentor/students/${row.studentId}`}
                          className="font-medium text-white hover:text-[#ECF59B] hover:underline"
                        >
                          {row.studentName}
                        </Link>
                        <div className="font-mono text-[11px] text-white/45">
                          {row.regNo ?? row.studentEmail}
                          {row.activeToken && (
                            <span className="ml-2 text-[#86EFAC]">
                              · Link Views: {row.tokenViewCount}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`font-mono text-[10px] ${riskBadgeClass(
                            row.riskLevel
                          )}`}
                        >
                          {row.riskLevel ? `${row.riskLevel} Risk` : "Unscored"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white">
                        {row.overallAttendancePct.toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        <span
                          className={
                            row.activeBacklogs > 0
                              ? "font-semibold text-[#FF8C73]"
                              : "text-white/70"
                          }
                        >
                          {row.activeBacklogs}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-white/70">
                        <div>{formatDateShort(row.lastCallDate)}</div>
                        {row.lastCallOutcome && (
                          <div className="text-[10px] text-white/45">
                            {CALL_OUTCOME_LABELS[row.lastCallOutcome]}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyStudentId === row.studentId}
                            onClick={() => handleCopyOrGenerateLink(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-[11px] font-medium text-white hover:border-[#ECF59B]/50 hover:text-[#ECF59B] disabled:opacity-50"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            {row.activeToken ? "Copy Link" : "Generate Link"}
                          </button>

                          <button
                            type="button"
                            disabled={busyStudentId === row.studentId}
                            onClick={() => openWhatsAppModal(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#86EFAC]/35 bg-[#86EFAC]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#86EFAC] hover:bg-[#86EFAC]/20 disabled:opacity-50"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            WhatsApp
                          </button>

                          <button
                            type="button"
                            onClick={() => openCallLogModal(row)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#C8B6FF]/35 bg-[#C8B6FF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#C8B6FF] hover:bg-[#C8B6FF]/20"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            Log Call
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              Guardian Call Outreach History
            </CardTitle>
            <CardDescription className="text-white/55">
              Immutable audit log of parent phone escalations and outcomes.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {callLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-white/50">
                No parent calls logged yet.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10 hover:bg-transparent">
                    <TableHead className="text-[11px] text-white/55">
                      Call Date
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Student
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Guardian
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Outcome
                    </TableHead>
                    <TableHead className="text-[11px] text-white/55">
                      Remarks
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {callLogs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="border-white/10 hover:bg-white/[0.02]"
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs text-white/75">
                        {formatDateShort(log.callDate)}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/mentor/students/${log.studentId}`}
                          className="font-medium text-white hover:text-[#ECF59B] hover:underline"
                        >
                          {log.studentName}
                        </Link>
                        <div className="font-mono text-[10px] text-white/45">
                          {log.regNo ?? "—"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-white/75">
                        <div>{log.guardianName ?? "Guardian"}</div>
                        {log.guardianPhone && (
                          <div className="font-mono text-[10px] text-white/45">
                            {log.guardianPhone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className="border-[#ECF59B]/35 bg-[#ECF59B]/10 font-mono text-[10px] text-[#ECF59B]"
                        >
                          {CALL_OUTCOME_LABELS[log.callOutcome]}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs text-xs text-white/70">
                        {log.remarks}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* WhatsApp Dispatcher Modal */}
      <Dialog
        open={Boolean(waTarget)}
        onOpenChange={(open) => !open && setWaTarget(null)}
      >
        <DialogContent className="max-w-xl border-white/15 bg-[#111116] text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              1-Click WhatsApp Guardian Dispatcher
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {waTarget
                ? `Dispatch verified progress advisory for ${waTarget.studentName}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {waTarget && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWaLang("EN")}
                    className={`rounded-md border px-3 py-1 text-xs font-medium ${
                      waLang === "EN"
                        ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                        : "border-white/15 bg-[#09090B] text-white/75"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaLang("HI")}
                    className={`rounded-md border px-3 py-1 text-xs font-medium ${
                      waLang === "HI"
                        ? "border-[#ECF59B] bg-[#ECF59B] text-[#09090B]"
                        : "border-white/15 bg-[#09090B] text-white/75"
                    }`}
                  >
                    हिन्दी (Hindi)
                  </button>
                </div>

                {waLink && (
                  <a
                    href={`/parent/${waTarget.activeToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#ECF59B] underline"
                  >
                    Preview Parent Report
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/75">
                  Guardian WhatsApp Phone (with country code or 10 digits)
                </label>
                <input
                  type="text"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="e.g. 9876543210 or +919876543210"
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/75">
                  Official Message Preview
                </label>
                <textarea
                  readOnly
                  rows={5}
                  value={waMessage}
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs leading-relaxed text-white/90 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={copyWhatsAppMessage}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#09090B] px-4 py-2 text-xs font-semibold text-white hover:border-white/30"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Message
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#86EFAC] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#86EFAC]/90"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Open in WhatsApp
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Log Call Modal */}
      <Dialog
        open={Boolean(callTarget)}
        onOpenChange={(open) => !open && setCallTarget(null)}
      >
        <DialogContent className="max-w-lg border-white/15 bg-[#111116] text-white">
          <DialogHeader>
            <DialogTitle className="text-base text-white">
              Log Guardian Phone Outreach
            </DialogTitle>
            <DialogDescription className="text-xs text-white/60">
              {callTarget
                ? `Record parent phone contact details for ${callTarget.studentName}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {callTarget && (
            <form onSubmit={submitCallLog} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/75">
                  Call Outcome
                </label>
                <select
                  value={callOutcome}
                  onChange={(e) =>
                    setCallOutcome(e.target.value as ParentCallOutcome)
                  }
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                >
                  {CALL_OUTCOME_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Guardian Name
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Parent / Guardian Name"
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-white/75">
                    Phone Number Called
                  </label>
                  <input
                    type="text"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-xs text-white focus:border-[#ECF59B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/75">
                  Call Notes / Remarks
                </label>
                <textarea
                  required
                  rows={3}
                  value={callRemarks}
                  onChange={(e) => setCallRemarks(e.target.value)}
                  placeholder="Summarize parent discussion, agreed meeting date, or follow-up plan..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#ECF59B] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCallTarget(null)}
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs text-white/75 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCall}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECF59B] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#ECF59B]/90 disabled:opacity-50"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  {submittingCall ? "Saving..." : "Save Call Log"}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
