import { z } from "zod/v4";

export const CalendarWindowSchema = z
  .object({
    name: z.string().trim().min(2, "Window name is required.").max(120),
    startDate: z.string().min(1, "Start date is required."),
    endDate: z.string().min(1, "End date is required."),
  })
  .refine(
    (d) => {
      const s = new Date(d.startDate);
      const e = new Date(d.endDate);
      return !Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime()) && e > s;
    },
    {
      message: "End date must be after start date.",
      path: ["endDate"],
    }
  );

export interface CalendarWindowInput {
  id: string;
  startDate: Date;
  endDate: Date;
}

/**
 * Returns true if [candidateStart, candidateEnd] overlaps any existing window
 * (excluding `excludeId` when editing).
 */
export function hasCalendarOverlap(
  existing: CalendarWindowInput[],
  candidateStart: Date,
  candidateEnd: Date,
  excludeId?: string
): boolean {
  const cStart = candidateStart.getTime();
  const cEnd = candidateEnd.getTime();
  for (const w of existing) {
    if (excludeId && w.id === excludeId) continue;
    const wStart = w.startDate.getTime();
    const wEnd = w.endDate.getTime();
    if (cStart <= wEnd && cEnd >= wStart) {
      return true;
    }
  }
  return false;
}
