import { z } from "zod/v4";

function makeCampusAvatarSvg(bg: string, accent: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" rx="24" fill="${bg}"/><circle cx="48" cy="36" r="16" fill="${accent}" opacity="0.9"/><path d="M22 80c2-15 13-24 26-24s24 9 26 24" fill="${accent}" opacity="0.65"/><text x="48" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#09090B">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const CURATED_CAMPUS_AVATARS = [
  {
    id: "lime",
    label: "Butter Lime",
    src: makeCampusAvatarSvg("#18181F", "#ECF59B", "ARR"),
  },
  {
    id: "mint",
    label: "Emerald Mint",
    src: makeCampusAvatarSvg("#141C18", "#86EFAC", "CSE"),
  },
  {
    id: "lavender",
    label: "Lavender",
    src: makeCampusAvatarSvg("#1A1726", "#C8B6FF", "ECE"),
  },
  {
    id: "pink",
    label: "Blush Pink",
    src: makeCampusAvatarSvg("#22161E", "#FFD6EE", "SCH"),
  },
  {
    id: "sky",
    label: "Sky Blue",
    src: makeCampusAvatarSvg("#131D27", "#C4E1F9", "LAB"),
  },
  {
    id: "yellow",
    label: "Warm Amber",
    src: makeCampusAvatarSvg("#211D13", "#FDE68A", "UNI"),
  },
] as const;

export function normalizePhoneDigits(value: string): string {
  return value.replace(/[\s\-().]/g, "").trim();
}

function isValidOptional10DigitPhone(value?: string): boolean {
  if (!value || !value.trim()) return true;
  return /^\d{10}$/.test(normalizePhoneDigits(value));
}

function isValidAvatarUrl(value?: string): boolean {
  if (!value || !value.trim()) return true;
  const v = value.trim();
  if (v.length > 450_000) return false;
  return v.startsWith("data:image/") || v.startsWith("/");
}

export const updateStudentSelfProfileSchema = z.object({
  avatarUrl: z
    .string()
    .trim()
    .optional()
    .refine((val) => isValidAvatarUrl(val), {
      message: "Avatar must be an uploaded image (< 300KB) or a curated campus avatar.",
    }),
  phone: z
    .string()
    .trim()
    .refine((val) => val === "" || /^\d{10}$/.test(normalizePhoneDigits(val)), {
      message: "Personal contact number must be a valid 10-digit number.",
    }),
  address: z
    .string()
    .trim()
    .max(300, "Current address cannot exceed 300 characters.")
    .optional(),
  permanentAddress: z
    .string()
    .trim()
    .max(300, "Permanent address cannot exceed 300 characters.")
    .optional(),
  emergencyContactPerson: z
    .string()
    .trim()
    .max(80, "Emergency contact name cannot exceed 80 characters.")
    .optional(),
  emergencyContactPhone: z
    .string()
    .trim()
    .optional()
    .refine((val) => isValidOptional10DigitPhone(val), {
      message: "Emergency contact phone must be a valid 10-digit number.",
    }),
  emergencyContact: z
    .string()
    .trim()
    .max(160, "Emergency contact cannot exceed 160 characters.")
    .optional(),
});

export type UpdateStudentSelfProfileInput = z.input<
  typeof updateStudentSelfProfileSchema
>;
