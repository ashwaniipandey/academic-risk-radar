const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function hasNoRecentContact(
  lastMeetingDate: Date | null | undefined,
  now: Date = new Date()
): boolean {
  if (!lastMeetingDate) return true;
  return now.getTime() - lastMeetingDate.getTime() > SEVEN_DAYS_MS;
}

export function isRiskRising(scores: Array<{ score: number }>): boolean {
  if (scores.length < 2) return false;
  return scores[0].score > scores[1].score;
}

export function isFollowUpOverdue(
  followUpDate: Date | null | undefined,
  status: string,
  now: Date = new Date()
): boolean {
  if (!followUpDate || status === "RESOLVED") return false;
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  return followUpDate.getTime() < startOfToday.getTime();
}
