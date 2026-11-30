/**
 * Rule-based suggestion templates for student risk reasons.
 * No external AI — purely deterministic.
 */

export type SuggestionType = "attendance" | "marks" | "assignments" | "trend";

/**
 * Extract the subject name from a reason string like:
 * "Maths attendance is 62%, below the 75% limit"
 */
function extractSubject(reason: string): string | null {
  // Patterns: "X attendance is ...", "Marks in X ...", "Assignment rate for X ..."
  const attendanceMatch = reason.match(/^(.+?)\s+attendance\s+is/i);
  if (attendanceMatch) return attendanceMatch[1].trim();

  const marksMatch = reason.match(/^(?:Marks|Internal marks)\s+(?:in|for)\s+(.+?)\s+/i);
  if (marksMatch) return marksMatch[1].trim();

  const assignMatch = reason.match(/^Assignment\s+(?:rate|submission\s+rate)\s+(?:in|for)\s+(.+?)\s+/i);
  if (assignMatch) return assignMatch[1].trim();

  return null;
}

export function getSuggestion(reason: string, type: SuggestionType): string {
  const subject = extractSubject(reason);
  const subjectLabel = subject ? `for ${subject}` : "";

  switch (type) {
    case "attendance":
      return subject
        ? `Try to attend every lecture of ${subject} for the next 2 weeks — even one or two extra classes can make a real difference to your attendance.`
        : "Try to attend every lecture for the next 2 weeks — regular attendance has a big impact on your standing.";

    case "marks":
      return subject
        ? `Ask your mentor about a tutoring session ${subjectLabel} — a little extra support can really help you improve.`
        : "Ask your mentor about a tutoring session — a little extra support can really help you improve.";

    case "assignments":
      return subject
        ? `Submit any pending assignments ${subjectLabel} this week to improve your completion rate — small consistent efforts add up.`
        : "Submit your pending assignments this week — small consistent efforts add up quickly.";

    case "trend":
      return "Let's review your study plan together — a quick chat with your mentor could help identify what's changed and how to get back on track.";

    default:
      return "Connect with your mentor to discuss your progress — they're here to help.";
  }
}

/**
 * Infer suggestion type from the reason string.
 */
export function inferSuggestionType(reason: string): SuggestionType {
  const lower = reason.toLowerCase();
  if (lower.includes("attendance")) return "attendance";
  if (lower.includes("assignment") || lower.includes("submission")) return "assignments";
  // "marks" takes priority over generic trend keywords
  if (lower.includes("mark") || lower.includes("pass")) return "marks";
  // Trend: score/grade declining without explicit "marks"
  if (
    lower.includes("drop") ||
    lower.includes("declin") ||
    lower.includes("fell") ||
    lower.includes("trend") ||
    lower.includes("score")
  )
    return "trend";
  return "marks";
}
