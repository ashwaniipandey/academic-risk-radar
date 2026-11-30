import type { NoteVisibility, Role } from "@prisma/client";

/**
 * Pure note-visibility filter used both server-side and for PDF export & tests.
 * - STUDENT sees ONLY SHARED_WITH_STUDENT notes.
 * - TEACHER sees FACULTY_ONLY, SHARED_WITH_STUDENT, and notes they authored.
 * - MENTOR, HOD, ADMIN see all three visibility levels.
 */
export function filterNotesForRole<
  T extends { visibility: NoteVisibility; authorId: string }
>(notes: T[], role: Role, actorId: string): T[] {
  if (role === "STUDENT") {
    return notes.filter((n) => n.visibility === "SHARED_WITH_STUDENT");
  }
  if (role === "TEACHER") {
    return notes.filter(
      (n) =>
        n.visibility === "FACULTY_ONLY" ||
        n.visibility === "SHARED_WITH_STUDENT" ||
        n.authorId === actorId
    );
  }
  return notes;
}
