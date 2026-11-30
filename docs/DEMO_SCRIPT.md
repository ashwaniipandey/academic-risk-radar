# Academic Risk Radar — 5-Minute Live Demo Script

**Goal:** Show the full loop from raw college records to early detection, forced temporary-password security, mentor intervention/escalation/reminders, student engagement, and HOD reporting.

---

## Before Starting (1 minute prep)
- Have an **Admin**, **Mentor**, **Student**, and **HOD** account ready in the same consistent lowercase department (e.g., `cse`), with the Student assigned to the Mentor.
- Prepare a small CSV/Excel batch (`source = DEMO`) including at least one student with low attendance (`55%`), low internal marks (`28%`), and missed assignments (`1/5`).

---

## Minute 1 — Admin Imports Data
1. Sign in as **Admin** and open **Import** (`/admin/import`).
2. Select `ACADEMIC_RECORDS` (and `STUDENTS`/`SUBJECTS` if starting fresh), tag source as `DEMO`, and upload the CSV/Excel file.
3. Map columns, click **Dry Run** to show clean validation, then click **Import**.
4. Mention that no fake data exists in code—all records enter here with a `source` label, and newly imported/created users are flagged with `mustChangePassword = true`.

## Minute 2 — Admin Recalculates Risk
1. Open **Risk Settings** (`/admin/risk`).
2. Point out the database-backed weights (`35%` Attendance, `30%` Marks, `20%` Assignments, `15%` Trend) and thresholds (`LOW < 35`, `MEDIUM 35–65`, `HIGH > 65`), plus the **What-if simulation** button.
3. Click **Recalculate now** and show the completed job status and updated High-risk count.

## Minute 3 — Mentor Sees Alert, Logs Intervention & Escalates / Reminds
1. Sign in as **Mentor** (`/mentor`).
2. Point to the **Unread Alerts** card and the **header bell badge**, then click **Mark read** to show the bell count dropping immediately without a full page reload.
3. Open the High-risk student's profile (`/mentor/students/[id]`), show the plain-language risk reasons, and log an **Intervention**:
   - Type: `Attendance Counselling`
   - Enter a **Private Note** (faculty-only) and a **Shared Note** (encouraging note for the student).
   - Add an **Action Item** (e.g., *"Attend all morning Maths labs this week"*).
   - Optionally click **Escalate** to send an escalation alert to the department **HOD**, or show **Bulk Reminder** on `/mentor/interventions`.

## Minute 4 — Student Sets Password, Sees Shared Note & Ticks Task
1. Sign in as that **Student** using their temporary password: show how `proxy.ts` enforces `/change-password` until a new `>= 10`-character password is set.
2. On `/student`, show the supportive guidance, clear reasons, and confirm the mentor's **private note is never exposed**.
3. Open **Action Plan** (`/student/action-plan`), show the **Shared Note**, and **tick the task checkbox** as completed.
4. Briefly open **Privacy & Data** (`/student/privacy`) to show the student can audit who viewed their record.

## Minute 5 — HOD Sees Department Overview, Escalations & Downloads PDF
1. Sign in as **HOD** (`/hod`).
2. Show the department-scoped **Overview**, **Attendance Heatmap** (`/hod/heatmap`), **Unattended Cases** (`/hod/unattended`), and the **header bell / Escalations** (`/hod/escalations`) if escalated in Minute 3.
3. Open **Reports** (`/hod/reports`) and click **Download PDF** for the monthly department report, noting **Impact Analysis** (`/hod/impact`) compares 30/60/90-day outcomes against matched same-department peers.
