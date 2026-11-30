# Academic Risk Radar — User Guide

Step-by-step instructions for all **5 roles** (`STUDENT`, `MENTOR`, `TEACHER`, `HOD`, `ADMIN`) in the Obsidian + Pastel Bento UMS & Early Warning portal.

---

## Student

1. **Sign in (`/login`)**: Sign in with your university email and password. New/reset accounts are gated at `/change-password` until you set a new password (`>= 10` characters, different from your temporary password).
2. **Dashboard (`/student`)**: Check your latest risk level (`LOW`, `MEDIUM`, `HIGH`), weighted drivers in plain language, supportive guidance, and 6-month risk trend chart.
3. **Subjects & Lecture Attendance (`/student/subjects`)**: Review overall aggregate attendance (`lecturesAttended / lecturesHeld`), per-subject SAFE/WARNING/CRITICAL status bands, internal marks, grades, and the **Attendance Calculator** showing exact classes needed (or skippable) for your target percentage.
4. **Action Plan, Tasks & Shared Notes (`/student/action-plan`)**:
   - Update **Assigned Faculty & Mentor Tasks** between `Pending`, `In Progress`, and `Completed` (completing a task notifies the assigner).
   - Tick off **Mentor Intervention Action Items**.
   - Read **Shared Notes** explicitly marked `SHARED_WITH_STUDENT` by faculty, mentors, or your HOD (private internal notes are never exposed).
5. **Two-Way Meeting Requests (`/student/meetings`)**:
   - Choose **My Mentor** or **Department HOD**, pick or enter a topic, set an optional preferred date/time, and send your request.
   - Track live request statuses (`Pending`, `Approved`, `Rescheduled`, `Declined`, `Completed`) with confirmed schedule & venue/meeting link, alongside scheduled mentor interventions.
6. **Alerts, Password & Privacy (`/account/password`, `/student/privacy`)**: Use the header bell to mark alerts read, change your password anytime, audit who viewed your 360° profile or downloaded reports, export your data (`JSON`/`CSV`), or submit a deletion request.

---

## Mentor

1. **Mentor Today (`/mentor`)**: Review your mentee risk breakdown, **Needs Attention** queue (High-risk mentees with no contact in 7 days), **Unread Alerts**, **Overdue Follow-ups**, **Meetings Today**, and **Pending Meeting Requests**.
2. **Priority Queue (`/mentor/students`)**: Search by name, email, or registration number (`regNo`) and inspect **Overall Attendance %** (`attended/held`), **CGPA**, **Residence pill** (`Hosteller` / `Day Scholar`), and coral **UMC / Discipline** badges at a glance.
3. **A-to-Z Student 360° Profile & PDF (`/mentor/students/[id]`)**:
   - View identity/guardian/hostel details, semester TGPA/backlog history, lecture-wise attendance, risk trend, UMC/discipline records, tasks, and faculty notes, or click **Download A-to-Z PDF Report**.
   - Use **UMS Tasks, Notes & Student Profile** to assign `StudentTask`s, send scoped notes (`MENTOR_AND_HOD` alerts HOD, `SHARED_WITH_STUDENT` alerts student), or update the student's A-to-Z profile (`regNo`, section, batch, CGPA, hostel/room, guardian contacts).
   - Use **Interventions** to log sessions with **Private Notes** (faculty/HOD/admin only), **Shared Notes**, action items, follow-up dates, or **Escalate** cases (`HOD` / `COUNSELLING`).
4. **Meeting Requests Inbox (`/mentor/meetings`)**: Filter mentee requests by status and **Approve & Schedule** (with date/time + venue/link), **Reschedule**, **Decline**, or **Mark Completed**.
5. **Bulk Reminders (`/mentor/interventions`)**: Filter interventions and send bulk alert reminders to up to 50 selected mentees at once.

---

## Teacher / Faculty

1. **Faculty Overview (`/teacher`)**: View assigned classes count, scoped student count, High-risk students, active UMC/discipline cases, recent assigned tasks, and authored notes.
2. **My Classes (`/teacher/classes`)**: Switch between your assigned `TeacherSubject` classes (or department subjects if unassigned) and click **Update Attendance & Marks** on any student to enter `lecturesHeld`, `lecturesAttended` (with live attendance `%` preview), `internalMarks`, `maxMarks`, `grade`, and assignments—automatically recalculating the student's risk score.
3. **Students Directory (`/teacher/students`)**: Filter scoped students (own department or enrolled in your assigned subjects) by search text, risk level, or **Active UMC / Discipline Only**, then open any student's full **A-to-Z 360° Profile** + PDF export (`/teacher/students/[id]`) with quick tabs to log UMC, assign tasks, or flag the mentor.
4. **UMC & Discipline Registry (`/teacher/discipline`)**: Filter cases by category (`UMC`, `DISCIPLINE`, `ATTENDANCE_WARNING`, `MISCONDUCT`) or status, click **Log New Case** (UMC, High, and Critical cases automatically alert both Mentor and Department HOD), and update cases you reported (`ACTIVE` → `UNDER_REVIEW` → `RESOLVED`).
5. **Tasks & Faculty Notes (`/teacher/tasks-notes`)**: Assign coursework/remediation tasks (`StudentTask`) and write visibility-scoped `FacultyNote`s (`MENTOR_AND_HOD`, `FACULTY_ONLY`, or `SHARED_WITH_STUDENT`).

---

## Head of Department (HOD)

1. **Overview (`/hod`)**: Monitor department risk counts, month-over-month deltas, 6-month High-risk trend, **Active UMC / Discipline Cases**, and **Pending Meeting Requests**.
2. **Department Analytics (`/hod/heatmap`, `/hod/mentors`, `/hod/unattended`)**: Spot weak subjects/semesters on the attendance heatmap, balance mentor caseloads, and send one-click reminders for High-risk students unattended for 14+ days.
3. **Escalations & Meeting Requests (`/hod/escalations`, `/hod/meetings`)**: Acknowledge/resolve mentor escalations with notes and schedule or respond to direct student meeting requests within your department.
4. **UMC & Discipline Oversight (`/hod/discipline`)**: Review all department UMC/discipline cases, log department-level cases, and resolve/update any department case (automatically alerting the reporting teacher and student mentor).
5. **Student 360° & Quick Actions (`/hod/students/[id]`)**: Inspect full student 360° profiles (including read-only private mentor notes), download A-to-Z PDF reports, and log UMC, assign tasks, or add notes directly.
6. **Impact & Monthly Reports (`/hod/impact`, `/hod/reports`)**: Inspect 30/60/90-day matched-control impact analysis and download the monthly department **PDF** report.

---

## Admin

1. **Overview (`/admin`)**: Monitor active users across all 5 roles, risk distribution, background risk jobs, pending escalations, and import health.
2. **Users, Mentors & Teacher Subjects (`/admin/users`)**: Create users (including `TEACHER` accounts), assign students to mentors in bulk, map faculty to subjects via `TeacherSubject` assignments, reset passwords, deactivate accounts, and send invite links. Keep department names spelled identically everywhere.
3. **Bulk Import Centre (`/admin/import`)**: Download templates or upload CSV/XLSX files across all **7** supported types (`STUDENTS`, `SUBJECTS`, `ENROLLMENTS`, `ACADEMIC_RECORDS`, `OUTCOMES`, `STUDENT_PROFILES`, `SEMESTER_RESULTS`), run **Dry Run** validation, execute imports tagged `DEMO`, `UCI`, or `LPU`, or purge test batches by source.
4. **Risk Engine (`/admin/risk`)**: Tune weights (`35%` Attendance / `30%` Marks / `20%` Assignments / `15%` Trend), pass mark, attendance limit, and thresholds; preview via **What-if simulation**; restore `SettingHistory` versions; and trigger **Recalculate now**.
5. **Governance & Reports**: Manage institution-wide impact (`/admin/impact`), email templates & digests (`/admin/notifications`), privacy/deletion anonymisation (`/admin/privacy`), model validation (`/admin/validation`), health (`/admin/health`), audit log (`/admin/audit`), Excel/PDF reports (`/admin/reports`), jobs (`/admin/jobs`), and calendar windows (`/admin/calendar`).
