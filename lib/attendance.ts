/**
 * Pure attendance calculator — no external dependencies.
 */

export interface AttendanceCalcResult {
  /** Student is already at or above the target — no action needed. */
  already: boolean;
  /** It is mathematically impossible to reach the target with any finite future lectures. */
  impossible: boolean;
  /** Number of consecutive lectures student must attend to reach the target. */
  needed: number;
  message: string;
}

/**
 * Calculate how many consecutive lectures (all attended) a student needs
 * to reach `target` percent attendance, given they have attended
 * `attended` out of `held` lectures so far.
 *
 * @param held      Total lectures held so far.
 * @param attended  Lectures attended so far (0 ≤ attended ≤ held).
 * @param target    Target attendance percentage (0–100).
 */
export function calcLecturesNeeded(
  held: number,
  attended: number,
  target: number
): AttendanceCalcResult {
  // Clamp / guard input
  const h = Math.max(0, Math.round(held));
  const a = Math.min(h, Math.max(0, Math.round(attended)));
  const t = Math.min(100, Math.max(0, target));

  const tFrac = t / 100;

  // Edge: no lectures yet
  if (h === 0) {
    return {
      already: false,
      impossible: false,
      needed: 0,
      message: "No lectures have been held yet — nothing to calculate.",
    };
  }

  const currentPct = (a / h) * 100;

  // Already at or above target
  if (currentPct >= t) {
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: `You're already at ${currentPct.toFixed(1)}% — above the ${t}% target. Keep it up!`,
    };
  }

  // We need: (a + n) / (h + n) >= tFrac
  // => a + n >= tFrac * (h + n)
  // => a + n >= tFrac*h + tFrac*n
  // => n(1 - tFrac) >= tFrac*h - a
  // => n >= (tFrac*h - a) / (1 - tFrac)

  if (tFrac >= 1) {
    // 100% target — impossible if any lecture was missed
    if (a < h) {
      return {
        already: false,
        impossible: true,
        needed: 0,
        message: "A 100% target is not reachable once you have missed a lecture.",
      };
    }
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: "You have perfect attendance!",
    };
  }

  const needed = Math.ceil((tFrac * h - a) / (1 - tFrac));

  if (needed <= 0) {
    return {
      already: true,
      impossible: false,
      needed: 0,
      message: `You're already at ${currentPct.toFixed(1)}% — above the ${t}% target. Keep it up!`,
    };
  }

  return {
    already: false,
    impossible: false,
    needed,
    message: `Attend the next ${needed} lecture${needed === 1 ? "" : "s"} without missing any to reach ${t}% attendance.`,
  };
}
