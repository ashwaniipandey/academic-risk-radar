# Academic Risk Radar — User Guide

Quick step-by-step instructions for each role.

---

## Student

1. **Sign in**: Open `/login` and sign in with your university email and password.
2. **First login with a temporary password**: If an admin created your account or reset your password, you will be redirected to `/change-password` to set a new password (minimum `10` characters, different from the temporary one) before accessing your dashboard.
3. **Check your status (`/student`)**: View your current risk badge (`LOW`, `MEDIUM`, `HIGH`), score, plain-language reasons, supportive suggestions, and 6-month progress chart.
4. **Review subjects (`/student/subjects`)**: Check attendance and internal marks per subject, and use the **Attendance Calculator** to see how many classes are needed to reach your target percentage.
5. **Complete your Action Plan (`/student/action-plan`)**: Read shared notes from your mentor and tick off tasks as you finish them.
6. **Manage meetings (`/student/meetings`)**: Check scheduled meetings or request a meeting with your mentor.
7. **Alerts, password & privacy**: Use the header bell to mark mentor alerts read (or **Mark all as read**), use **Change password** in the header (`/account/password`) anytime, and open `/student/privacy` to see who viewed your data, download your records (`JSON`/`CSV`), or request account deletion.

---

## Mentor

1. **Sign in (`/mentor`)**: Review your **My Students** risk counts, **Needs Attention** queue (High-risk mentees without contact in the last 7 days), **Unread Alerts**, **Overdue Follow-ups**, and **Meetings Today**. (Change temporary passwords at `/change-password` on first login, or anytime via **Change password** in the header.)
2. **Manage alerts**: Click **Mark read** on the dashboard card or open the header bell to mark individual alerts read or **Mark all as read**.
3. **Browse mentees (`/mentor/students`)**: Search by name/email or filter by risk level, then click a student to open `/mentor/students/[id]`.
4. **Log an intervention (`/mentor/students/[id]`)**:
   - Select the intervention type, meeting date, status (`OPEN`, `IN_PROGRESS`, `RESOLVED`), and outcome (`IMPROVED`, `NO_CHANGE`, `ESCALATED`).
   - Add **Private Notes** (faculty/admin only) and **Shared Notes** (visible to the student).
   - Add **Action Items** with due dates and set a follow-up date.
5. **Escalate a case**: From an intervention record, choose **Escalate** (`HOD` or `COUNSELLING` / Admin) with a reason—this creates a pending escalation and sends an alert to your department HOD (or Admin).
6. **Send bulk reminders (`/mentor/interventions`)**: Filter interventions and send bulk reminder alerts to multiple selected students at once.

---

## Head of Department (HOD)

1. **Overview (`/hod`)**: View your department's risk distribution, month-over-month deltas, and 6-month High-risk trend.
2. **Attendance Heatmap (`/hod/heatmap`)**: Spot subjects and semesters with low average attendance across your department.
3. **Mentors (`/hod/mentors`)**: Review mentor caseloads and High-risk student counts inside your department.
4. **Unattended Cases (`/hod/unattended`)**: Identify High-risk students with no intervention in the last 14 days and send a one-click reminder alert to their mentor.
5. **Escalations (`/hod/escalations`)**: Watch the header bell for incoming escalation alerts, then mark escalations **Acknowledged** or **Resolved** with a response note (automatically notifying the mentor).
6. **Impact & Reports (`/hod/impact`, `/hod/reports`)**: Inspect 30/60/90-day matched impact analysis for your department and download the monthly department **PDF** report.

---

## Admin

1. **Overview (`/admin`)**: Check active users by role, risk breakdown, last risk job status, pending escalations, and failed imports in the last 7 days.
2. **Manage Users (`/admin/users`)**: Create users or reset passwords (both generate a one-time temporary password and set `mustChangePassword = true`), edit roles/departments, deactivate accounts, bulk-assign mentors, and send invite links. Ensure department names are spelled identically (e.g., all lowercase `"cse"`).
3. **Import Data (`/admin/import`)**: Download sample CSV templates or upload CSV/Excel files (`STUDENTS`, `SUBJECTS`, `ENROLLMENTS`, `ACADEMIC_RECORDS`, `OUTCOMES`), run **Dry Run** validation, execute imports tagged `DEMO`, `UCI`, or `LPU` (new imported students start with `mustChangePassword = true`), or delete test batches by source.
4. **Risk Engine (`/admin/risk`)**: Edit factor weights (must sum to `100%`), thresholds, attendance limit, and pass mark; run **What-if simulation** before saving; restore previous `SettingHistory` versions; and click **Recalculate now**.
5. **Platform Governance**: Monitor header escalation alerts, institution-wide impact (`/admin/impact`), email templates & digests (`/admin/notifications`), privacy/deletion requests (`/admin/privacy`), model validation (`/admin/validation`), health (`/admin/health`), audit log (`/admin/audit`), reports (`/admin/reports`), jobs (`/admin/jobs`), and calendar windows (`/admin/calendar`).
