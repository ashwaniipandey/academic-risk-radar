# Academic Risk Radar — 6-Minute Live Demo Script

**Goal:** Demonstrate the complete 5-role UMS & Early Warning loop—from bulk import and configurable 4-factor risk scoring to Teacher class/UMC entry, Mentor 360° interventions, Student tasks/meeting requests, and HOD oversight & matched-control impact.

---

## Before Starting (1 minute prep)
- Have **Admin**, **Teacher**, **Mentor**, **Student**, and **HOD** accounts ready in the same consistent department (e.g., `CSE`), with the Student assigned to the Mentor and the Teacher mapped to a subject (`TeacherSubject`) in which the Student is enrolled.
- Prepare a CSV/XLSX batch (`source = DEMO`) covering `ACADEMIC_RECORDS` (with `lecturesHeld` / `lecturesAttended`, e.g., `24/40` = `60%`) and `STUDENT_PROFILES` (`regNo`, `cgpa`, `HOSTELLER`, guardian contact).

---

## Minute 1 — Admin Bulk Import & A-to-Z Setup (`/admin/import`, `/admin/users`)
1. Sign in as **Admin** and open **Import** (`/admin/import`).
2. Highlight all **7** supported import types (`STUDENTS`, `SUBJECTS`, `ENROLLMENTS`, `ACADEMIC_RECORDS`, `OUTCOMES`, `STUDENT_PROFILES`, `SEMESTER_RESULTS`).
3. Upload a `STUDENT_PROFILES` or `ACADEMIC_RECORDS` batch tagged `DEMO`, run **Dry Run** validation, then execute **Import**.
4. Briefly show `/admin/users` where `TEACHER` accounts are mapped to classes (`TeacherSubject`) and new accounts start with `mustChangePassword = true`.

## Minute 2 — Configurable Risk Engine & What-If Simulation (`/admin/risk`)
1. Open **Risk Settings** (`/admin/risk`).
2. Show the database-backed weights (`35%` Attendance, `30%` Marks, `20%` Assignments, `15%` Trend) and thresholds (`LOW < 35`, `MEDIUM 35–65`, `HIGH > 65`), plus **What-if simulation** and versioned `SettingHistory`.
3. Click **Recalculate now** to confirm risk recalculation completes cleanly.

## Minute 3 — Teacher Class Entry & UMC Alerting (`/teacher`)
1. Sign in as **Teacher** (`/teacher`) and note the `#86EFAC` mint Teacher badge and Obsidian Bento KPI cards.
2. Open **My Classes** (`/teacher/classes`), select a subject, and click **Update Attendance & Marks** on a student—type `lecturesHeld` and `lecturesAttended` to show the live `%` preview and automatic risk recalculation on save.
3. Open **UMC & Discipline** (`/teacher/discipline`) (or the student's **360° Profile** at `/teacher/students/[id]`), log an `UMC` (`HIGH`) case, and explain that **both the Mentor and Department HOD** receive unread alerts automatically.
4. Assign a `StudentTask` or `MENTOR_AND_HOD` `FacultyNote` from `/teacher/tasks-notes`.

## Minute 4 — Mentor Priority Queue, 360° PDF & Meeting Scheduling (`/mentor`)
1. Sign in as **Mentor** (`/mentor`) and check the **Header Alert Bell** + **Pending Meeting Requests** card.
2. Open **My Students** (`/mentor/students`) to point out exact **Overall Attendance %** (`attended/held`), **CGPA**, **Hosteller/Day Scholar** pill, and the coral **UMC** badge right in the queue table.
3. Open the student's **360° Profile** (`/mentor/students/[id]`):
   - Show the A-to-Z tabs (Academics, Risk Trend, UMC/Discipline, Tasks & Notes) and click **Download A-to-Z PDF Report**.
   - Use **UMS Tasks, Notes & Student Profile** to update hostel/guardian info or send a `SHARED_WITH_STUDENT` note, and log an **Intervention** (showing **Private Notes** vs **Shared Notes**).

## Minute 5 — Student Portal: Tasks, Exact Calculator & Meeting Request (`/student`)
1. Sign in as the **Student** (note `proxy.ts` enforces `/change-password` on any temporary password until replaced with `>= 10` chars).
2. Open **Subjects** (`/student/subjects`) to show exact lecture-wise attendance (`attended / held`) and the **Attendance Calculator**.
3. Open **Action Plan** (`/student/action-plan`): switch the assigned `StudentTask` status to **Completed** (notifying the teacher/mentor), view **Shared Notes**, and confirm internal `FACULTY_ONLY` / `MENTOR_AND_HOD` / private intervention notes are never exposed.
4. Open **My Meetings** (`/student/meetings`), send a structured **Meeting Request** to either **My Mentor** or **Department HOD**, then review `/student/privacy` ("Who Viewed My Data").

## Minute 6 — HOD Oversight, Meeting Confirmation & Impact PDF (`/hod`)
1. Sign in as **HOD** (`/hod`).
2. Open **UMC & Discipline** (`/hod/discipline`) to review and resolve the department case (notifying the reporting teacher and mentor).
3. Open **Meetings** (`/hod/meetings`) to **Approve & Schedule** a student request with date, time, and venue/link.
4. Open **Impact Analysis** (`/hod/impact`) and **Reports** (`/hod/reports`) to explain the 30/60/90-day matched peer comparison (`n >= 5` rule) and download the monthly department PDF report.
