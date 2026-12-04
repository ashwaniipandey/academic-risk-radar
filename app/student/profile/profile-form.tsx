"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ImagePlus, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
import { updateStudentSelfProfile } from "@/app/student/actions";
import { CURATED_CAMPUS_AVATARS } from "@/lib/student/profile-validation";

interface ProfileFormProps {
  studentName: string;
  initialData: {
    avatarUrl: string | null;
    phone: string | null;
    address: string | null;
    permanentAddress: string | null;
    emergencyContact: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
  };
}

function splitEmergencyContact(
  combined: string | null,
  fallbackName: string | null,
  fallbackPhone: string | null
): { person: string; phone: string } {
  if (combined && combined.trim()) {
    const match = combined.trim().match(/^(.+?)\s*\((\d{10})\)$/);
    if (match) {
      return { person: match[1].trim(), phone: match[2] };
    }
    if (/^\d{10}$/.test(combined.trim())) {
      return { person: fallbackName ?? "", phone: combined.trim() };
    }
    return { person: combined.trim(), phone: fallbackPhone ?? "" };
  }
  return {
    person: fallbackName ?? "",
    phone: fallbackPhone ?? "",
  };
}

export function StudentProfileForm({
  studentName,
  initialData,
}: ProfileFormProps) {
  const router = useRouter();
  const initialEmergency = splitEmergencyContact(
    initialData.emergencyContact,
    initialData.guardianName,
    initialData.guardianPhone
  );

  const [avatarUrl, setAvatarUrl] = React.useState(
    initialData.avatarUrl ?? CURATED_CAMPUS_AVATARS[0].src
  );
  const [phone, setPhone] = React.useState(initialData.phone ?? "");
  const [address, setAddress] = React.useState(initialData.address ?? "");
  const [permanentAddress, setPermanentAddress] = React.useState(
    initialData.permanentAddress ?? ""
  );
  const [emergencyPerson, setEmergencyPerson] = React.useState(
    initialEmergency.person
  );
  const [emergencyPhone, setEmergencyPhone] = React.useState(
    initialEmergency.phone
  );

  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [successMsg, setSuccessMsg] = React.useState("");

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrorMsg("Please upload a PNG, JPG, or WEBP image.");
      return;
    }

    if (file.size > 300 * 1024) {
      setErrorMsg("Profile image must be under 300 KB.");
      return;
    }

    setErrorMsg("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    const res = await updateStudentSelfProfile({
      avatarUrl,
      phone,
      address,
      permanentAddress,
      emergencyContactPerson: emergencyPerson,
      emergencyContactPhone: emergencyPhone,
    });

    setSaving(false);

    if (res.ok) {
      setSuccessMsg(res.message);
      router.refresh();
    } else {
      setErrorMsg(res.error);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Avatar Section */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0B10] p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#ECF59B]/40 bg-[#14141B] flex items-center justify-center">
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarUrl}
                alt={`${studentName} avatar`}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound className="h-8 w-8 text-white/40" aria-hidden="true" />
            )}
          </div>

          <div className="space-y-2 flex-1 min-w-[200px]">
            <p className="text-sm font-semibold text-white">
              Profile Photo / Campus Avatar
            </p>
            <p className="text-xs text-white/55">
              Upload a photo (PNG, JPG, WEBP under 300 KB) or choose a curated
              campus avatar below.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#111116] px-3 py-1.5 text-xs font-medium text-white hover:border-[#ECF59B]/50 hover:text-[#ECF59B] transition-colors">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                disabled={saving}
              />
            </label>
          </div>
        </div>

        {/* Curated Campus Avatars */}
        <div className="space-y-2">
          <span className="block text-[11px] font-mono uppercase tracking-wider text-white/50">
            Curated Campus Avatars
          </span>
          <div className="flex flex-wrap gap-2.5">
            {CURATED_CAMPUS_AVATARS.map((preset) => {
              const selected = avatarUrl === preset.src;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarUrl(preset.src)}
                  aria-label={`Select ${preset.label} avatar`}
                  aria-pressed={selected}
                  className={`rounded-xl border p-1 transition-all ${
                    selected
                      ? "border-[#ECF59B] bg-[#ECF59B]/15 ring-2 ring-[#ECF59B]/40"
                      : "border-white/10 bg-[#111116] hover:border-white/30"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preset.src}
                    alt={preset.label}
                    className="h-10 w-10 rounded-lg"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Contact & Addresses */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="self-phone"
            className="flex items-center gap-1.5 text-xs font-medium text-white/75"
          >
            <Phone className="h-3.5 w-3.5 text-[#ECF59B]" aria-hidden="true" />
            Personal Contact Number (10 Digits)
          </label>
          <input
            id="self-phone"
            type="tel"
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 9876543210"
            maxLength={15}
            disabled={saving}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="self-current-address"
            className="block text-xs font-medium text-white/75"
          >
            Current Address (Hostel Room / Day-Scholar Address)
          </label>
          <input
            id="self-current-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. BH-4 Room 312 or Sector 14, Chandigarh"
            maxLength={300}
            disabled={saving}
            className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="self-perm-address"
          className="block text-xs font-medium text-white/75"
        >
          Permanent Address (Home City / State)
        </label>
        <input
          id="self-perm-address"
          type="text"
          value={permanentAddress}
          onChange={(e) => setPermanentAddress(e.target.value)}
          placeholder="e.g. 42 Civil Lines, Jaipur, Rajasthan"
          maxLength={300}
          disabled={saving}
          className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
        />
      </div>

      {/* Emergency Contact */}
      <div className="rounded-2xl border border-white/10 bg-[#0B0B10] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#86EFAC]" aria-hidden="true" />
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
            Emergency Contact
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="self-em-person"
              className="block text-xs font-medium text-white/75"
            >
              Emergency Contact Person
            </label>
            <input
              id="self-em-person"
              type="text"
              value={emergencyPerson}
              onChange={(e) => setEmergencyPerson(e.target.value)}
              placeholder="e.g. Rajesh Sharma (Father)"
              maxLength={80}
              disabled={saving}
              className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="self-em-phone"
              className="block text-xs font-medium text-white/75"
            >
              Emergency Phone Number (10 Digits)
            </label>
            <input
              id="self-em-phone"
              type="tel"
              inputMode="numeric"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="e.g. 9811122233"
              maxLength={15}
              disabled={saving}
              className="w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-white placeholder:text-white/35 focus:border-[#ECF59B]/60 focus:outline-none focus:ring-2 focus:ring-[#ECF59B]/30"
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[#FB7185] bg-[#4C0519]/90 px-4 py-3 text-xs font-medium text-[#FFE4E6]"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#ECF59B]/50 bg-[#ECF59B]/12 px-4 py-3 text-xs font-semibold text-[#ECF59B]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#ECF59B] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-white transition-colors disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? "Saving Changes…" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
