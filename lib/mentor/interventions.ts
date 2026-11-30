export const INTERVENTION_TYPES = [
  "ATTENDANCE_COUNSELLING",
  "MARKS_IMPROVEMENT",
  "TUTORING",
  "PERSONAL_ISSUE",
  "OTHER",
] as const;

export type InterventionTypeValue = (typeof INTERVENTION_TYPES)[number];

export interface NoteTemplate {
  id: string;
  label: string;
  type: InterventionTypeValue;
  privateNotes: string;
  sharedNotes: string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: "attendance",
    label: "Attendance Counselling",
    type: "ATTENDANCE_COUNSELLING",
    privateNotes:
      "Discussed recent absences and barriers to attending morning lectures. Agreed on weekly attendance check-ins.",
    sharedNotes:
      "Action plan: attend all scheduled classes over the next 2 weeks and notify your mentor in advance if an absence is unavoidable.",
  },
  {
    id: "marks",
    label: "Marks Improvement",
    type: "MARKS_IMPROVEMENT",
    privateNotes:
      "Reviewed recent internal assessment gaps and identified weak topics requiring structured practice.",
    sharedNotes:
      "Action plan: complete weekly practice problem sets and attend faculty office hours for core subjects.",
  },
  {
    id: "personal",
    label: "Personal Issue Referral",
    type: "PERSONAL_ISSUE",
    privateNotes:
      "Student shared personal/wellbeing challenges impacting academics. Recommended campus counselling support.",
    sharedNotes:
      "Follow-up scheduled to review workload adjustments and connect with university student support services.",
  },
];
