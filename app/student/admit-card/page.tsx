import { Suspense } from "react";
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentAdmitCardStatus } from "@/lib/admit-card";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import {
  CondonationRequestForm,
  PrintHallTicketButton,
} from "@/app/student/admit-card/admit-card-actions";
import { Badge } from "@/components/ui/badge";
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

function QrVerificationGraphic({ code }: { code: string }) {
  // Deterministic CSP-safe inline SVG QR pattern (visual digital pass stamp)
  const cells: Array<[number, number]> = [
    [0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2],
    [6, 0], [7, 0], [8, 0], [6, 1], [8, 1], [6, 2], [7, 2], [8, 2],
    [0, 6], [1, 6], [2, 6], [0, 7], [2, 7], [0, 8], [1, 8], [2, 8],
    [4, 1], [4, 3], [5, 2], [4, 5], [5, 4], [6, 4], [7, 5], [8, 4],
    [4, 7], [5, 6], [6, 7], [7, 8], [8, 7], [3, 4], [5, 8],
  ];

  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-[#ECF59B]/35 bg-[#09090B] p-3 print:border-black print:bg-white">
      <svg
        viewBox="0 0 9 9"
        className="h-16 w-16 text-[#ECF59B] print:text-black"
        role="img"
        aria-label={`Verification QR ${code}`}
      >
        {cells.map(([x, y], idx) => (
          <rect
            key={idx}
            x={x + 0.1}
            y={y + 0.1}
            width="0.8"
            height="0.8"
            rx="0.12"
            fill="currentColor"
          />
        ))}
      </svg>
      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold tracking-wider text-[#86EFAC] print:text-black">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        VERIFIED DIGITAL PASS
      </span>
      <span className="font-mono text-[9px] text-white/55 print:text-black">
        {code}
      </span>
    </div>
  );
}

async function AdmitCardContent() {
  const user = await requireRole("STUDENT");
  const data = await getStudentAdmitCardStatus(user.id);

  if (!data) {
    return (
      <PortalShell
        userName={user.name ?? "Student"}
        role={user.role}
        navItems={getStudentNavItems("/student/admit-card")}
        title="Exam Admit Card"
      >
        <Card className="border-white/10 bg-[#111116]">
          <CardContent className="py-10 text-center text-sm text-white/60">
            Student profile unavailable. Contact your administrator.
          </CardContent>
        </Card>
      </PortalShell>
    );
  }

  const isIssued =
    data.status === "ELIGIBLE" || data.status === "APPROVED_CONDONATION";

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/admit-card")}
      title="Exam Admit Card"
    >
      <div className="space-y-6">
        {/* DETAINED VIEW */}
        {data.status === "DETAINED" && (
          <Card className="border-[#FB7185] bg-[#4C0519]/90 text-[#FFE4E6]">
            <CardContent className="p-6 space-y-3">
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#FB7185]"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold uppercase tracking-wider text-[#FB7185]">
                    Exam Eligibility Detained
                  </p>
                  <p className="text-sm leading-relaxed text-[#FFE4E6]">
                    Admit Card Withheld: You are detained from taking End-Term
                    Examinations due to critical attendance (
                    <span className="font-mono font-semibold">
                      {data.overallAttendancePct.toFixed(1)}%
                    </span>
                    ) or disciplinary action. Please meet your HOD.
                  </p>
                  <p className="text-xs text-[#FECDD3]">{data.message}</p>
                  {data.condonation?.reviewRemarks && (
                    <p className="border-l-2 border-[#FB7185] pl-3 text-xs text-[#FFE4E6]/90">
                      HOD Remarks: {data.condonation.reviewRemarks}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CONDONATION REQUIRED VIEW */}
        {data.status === "CONDONATION_REQUIRED" && (
          <Card className="border-amber-400/45 bg-amber-400/10">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Clock
                  className="mt-0.5 h-6 w-6 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold uppercase tracking-wider text-amber-300">
                    Condonation Approval Pending
                  </p>
                  <p className="text-sm leading-relaxed text-amber-100">
                    Admit Card Pending HOD Condonation: Your attendance is{" "}
                    <span className="font-mono font-semibold text-[#ECF59B]">
                      {data.overallAttendancePct.toFixed(1)}%
                    </span>
                    . Submit your medical/duty proof to the HOD office. Current
                    Status:{" "}
                    <span className="font-mono font-semibold uppercase">
                      {data.condonation?.status ?? "PENDING SUBMISSION"}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <CondonationRequestForm
                existingReason={data.condonation?.reason ?? null}
                existingStatus={data.condonation?.status ?? null}
              />
            </CardContent>
          </Card>
        )}

        {/* OFFICIAL HALL TICKET VIEW (ELIGIBLE or APPROVED_CONDONATION) */}
        {isIssued && (
          <Card className="border-[#ECF59B]/40 bg-[#111116] print:border-2 print:border-black print:bg-white print:text-black">
            <CardHeader className="border-b border-white/10 pb-5 print:border-black">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <GraduationCap
                      className="h-5 w-5 text-[#ECF59B] print:text-black"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[#ECF59B] print:text-black">
                      {data.academicYear} · {data.term}
                    </span>
                  </div>
                  <CardTitle className="font-display text-lg sm:text-xl text-white print:text-black">
                    OFFICIAL END-TERM EXAMINATION HALL TICKET
                  </CardTitle>
                  <CardDescription className="flex flex-wrap items-center gap-2 text-xs text-white/65 print:text-black">
                    <span className="inline-flex items-center gap-1 text-emerald-300 print:text-black font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {data.message}
                    </span>
                    {data.status === "APPROVED_CONDONATION" && (
                      <Badge
                        variant="outline"
                        className="border-[#ECF59B]/45 bg-[#ECF59B]/10 font-mono text-[10px] text-[#ECF59B] print:border-black print:text-black"
                      >
                        CONDONATION APPROVED
                      </Badge>
                    )}
                  </CardDescription>
                </div>

                <PrintHallTicketButton />
              </div>
            </CardHeader>

            <CardContent className="pt-6 space-y-6">
              {/* Student Identity + Photo + QR Strip */}
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-white/10 bg-[#0B0B10] p-4 print:border-black print:bg-white">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#16161E] flex items-center justify-center print:border-black">
                    {data.student.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={data.student.avatarUrl}
                        alt={data.student.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound
                        className="h-8 w-8 text-white/40 print:text-black"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 text-xs">
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-white/45 print:text-gray-600">
                        Candidate Name
                      </span>
                      <span className="text-sm font-semibold text-white print:text-black">
                        {data.student.name}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-white/45 print:text-gray-600">
                        Registration No
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#ECF59B] print:text-black">
                        {data.student.regNo ?? "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-white/45 print:text-gray-600">
                        Roll No / Section
                      </span>
                      <span className="font-mono text-xs text-white/85 print:text-black">
                        {data.student.rollNo}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-white/45 print:text-gray-600">
                        Branch / Semester
                      </span>
                      <span className="text-xs text-white/85 print:text-black">
                        {data.student.department ?? "N/A"} ·{" "}
                        {data.student.currentSemester ?? "Current Term"}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-white/45 print:text-gray-600">
                        Aggregate Attendance
                      </span>
                      <span className="font-mono text-xs font-semibold text-emerald-300 print:text-black">
                        {data.overallAttendancePct.toFixed(1)}% (
                        {data.totalClassesAttended}/{data.totalClassesHeld})
                      </span>
                    </div>
                  </div>
                </div>

                <QrVerificationGraphic code={data.verificationCode} />
              </div>

              {/* Exam Timetable & Schedule Table */}
              <div className="space-y-2.5">
                <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-white/65 print:text-black">
                  Examination Timetable &amp; Room Allocation
                </h2>
                {data.subjects.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-white/50">
                    No enrolled subjects found for examination scheduling.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-white/10 print:border-black">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10 print:border-black">
                          <TableHead>Subject Code</TableHead>
                          <TableHead>Subject Name</TableHead>
                          <TableHead>Exam Date</TableHead>
                          <TableHead>Reporting Time</TableHead>
                          <TableHead>Exam Hall / Room No</TableHead>
                          <TableHead className="text-right">Attendance %</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.subjects.map((sub) => (
                          <TableRow
                            key={sub.subjectId}
                            className="border-white/10 print:border-black"
                          >
                            <TableCell className="font-mono text-xs font-semibold text-[#ECF59B] print:text-black">
                              {sub.subjectCode}
                            </TableCell>
                            <TableCell className="text-xs font-medium text-white print:text-black">
                              {sub.subjectName}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-white/80 print:text-black">
                              {sub.examDate}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-white/80 print:text-black">
                              {sub.reportingTime}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-white/85 print:text-black">
                              {sub.examHall}
                            </TableCell>
                            <TableCell className="text-right font-mono text-xs text-emerald-300 print:text-black">
                              {sub.attendancePct.toFixed(1)}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {data.condonation?.reviewRemarks && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 print:border-black print:bg-white print:text-black">
                  <span className="font-semibold">HOD Condonation Endorsement: </span>
                  {data.condonation.reviewRemarks}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Subject Eligibility Breakdown when withheld/pending */}
        {!isIssued && data.subjects.length > 0 && (
          <Card className="border-white/10 bg-[#111116]">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-white">
                Subject-Wise Attendance Summary ({data.overallAttendancePct.toFixed(1)}% Overall)
              </CardTitle>
              <CardDescription className="text-white/55">
                Current lecture standing across enrolled subjects.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/10">
                    <TableHead>Code</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Attended / Held</TableHead>
                    <TableHead className="text-right">Attendance %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.subjects.map((sub) => (
                    <TableRow key={sub.subjectId} className="border-white/10">
                      <TableCell className="font-mono text-xs text-[#ECF59B]">
                        {sub.subjectCode}
                      </TableCell>
                      <TableCell className="text-xs text-white">
                        {sub.subjectName}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white/75">
                        {sub.lecturesAttended} / {sub.lecturesHeld}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-white">
                        {sub.attendancePct.toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </PortalShell>
  );
}

export default function StudentAdmitCardPage() {
  return (
    <Suspense
      fallback={<RadarLoader label="VERIFYING EXAM ADMIT CARD..." />}
    >
      <AdmitCardContent />
    </Suspense>
  );
}
