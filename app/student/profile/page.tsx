import { Suspense } from "react";
import { Lock } from "lucide-react";
import { requireRole } from "@/lib/permissions";
import { getStudentNavItems } from "@/lib/student-nav";
import { getStudentFullProfile } from "@/lib/students/full-profile";
import { prisma } from "@/lib/prisma";
import { PortalShell } from "@/components/portal-shell";
import { RadarLoader } from "@/components/ui/radar-loader";
import { RiskBadge } from "@/components/risk-badge";
import { StudentProfileForm } from "@/app/student/profile/profile-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function StudentProfileContent() {
  const user = await requireRole("STUDENT");

  const [fullProfile, selfProfile] = await Promise.all([
    getStudentFullProfile(user, user.id),
    prisma.studentProfile.findUnique({
      where: { studentId: user.id },
      select: {
        avatarUrl: true,
        phone: true,
        address: true,
        permanentAddress: true,
        emergencyContact: true,
        guardianName: true,
        guardianPhone: true,
      },
    }),
  ]);

  const student = fullProfile?.student;
  const sp = fullProfile?.studentProfile;
  const latestRisk = fullProfile?.latestRisk;

  return (
    <PortalShell
      userName={user.name ?? "Student"}
      role={user.role}
      navItems={getStudentNavItems("/student/profile")}
      title="My Profile"
    >
      <div className="space-y-6">
        {/* System-Locked Academic Badges */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base text-white">
                  University Academic Identity
                </CardTitle>
                <CardDescription className="text-white/55">
                  Official academic records synced from institutional registration.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="inline-flex items-center gap-1.5 border-white/15 bg-white/[0.04] font-mono text-[11px] text-white/75"
              >
                <Lock className="h-3 w-3 text-[#ECF59B]" aria-hidden="true" />
                Managed by University
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-white/45">
                <span>Full Name &amp; Email</span>
                <Lock className="h-3 w-3 text-white/35" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-white">
                {student?.name ?? user.name ?? "Student"}
              </p>
              <p className="truncate font-mono text-xs text-white/60">
                {student?.email ?? user.email}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-white/45">
                <span>Reg No &amp; Section / Batch</span>
                <Lock className="h-3 w-3 text-white/35" aria-hidden="true" />
              </div>
              <p className="font-mono text-sm font-semibold text-[#ECF59B]">
                {sp?.regNo ?? "Pending Assignment"}
              </p>
              <p className="text-xs text-white/60">
                {[
                  sp?.section ? `Sec ${sp.section}` : null,
                  sp?.batch ? `Batch ${sp.batch}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Section N/A"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-white/45">
                <span>Department / Branch</span>
                <Lock className="h-3 w-3 text-white/35" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-white">
                {student?.department ?? user.department ?? "Not Assigned"}
              </p>
              <p className="text-xs text-white/55">
                {sp?.residenceType === "HOSTELLER" ? "Hosteller" : "Day Scholar"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-white/45">
                <span>Semester &amp; Standing</span>
                <Lock className="h-3 w-3 text-white/35" aria-hidden="true" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-white">
                  {sp?.currentSemester ?? "Current Term"}
                </span>
                {latestRisk && <RiskBadge level={latestRisk.level} />}
              </div>
              <p className="font-mono text-xs text-white/60">
                {sp?.cgpa != null ? `CGPA: ${sp.cgpa.toFixed(2)} / 10` : "CGPA N/A"}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B0B10] p-3.5 space-y-1 sm:col-span-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase text-white/45">
                <span>Assigned Mentor</span>
                <Lock className="h-3 w-3 text-white/35" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-[#86EFAC]">
                {student?.mentor?.name ?? "Not Assigned Yet"}
              </p>
              <p className="font-mono text-xs text-white/60">
                {student?.mentor?.email ?? "Contact department administration for mentor mapping"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Editable Personal & Emergency Details */}
        <Card className="border-white/10 bg-[#111116]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-white">
              Personal &amp; Emergency Details
            </CardTitle>
            <CardDescription className="text-white/55">
              Keep your avatar, phone number, current/permanent addresses, and
              emergency contact up to date.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StudentProfileForm
              studentName={student?.name ?? user.name ?? "Student"}
              initialData={{
                avatarUrl: selfProfile?.avatarUrl ?? null,
                phone: selfProfile?.phone ?? sp?.phone ?? null,
                address: selfProfile?.address ?? null,
                permanentAddress: selfProfile?.permanentAddress ?? null,
                emergencyContact: selfProfile?.emergencyContact ?? null,
                guardianName: sp?.guardianName ?? null,
                guardianPhone: sp?.guardianPhone ?? null,
              }}
            />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function StudentProfilePage() {
  return (
    <Suspense
      fallback={<RadarLoader label="LOADING STUDENT PROFILE HUB..." />}
    >
      <StudentProfileContent />
    </Suspense>
  );
}
