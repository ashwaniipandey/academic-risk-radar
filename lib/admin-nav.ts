import type { PortalNavItem } from "@/components/portal-shell";

export type AdminActiveHref =
  | "/admin"
  | "/admin/users"
  | "/admin/import"
  | "/admin/risk"
  | "/admin/impact"
  | "/admin/audit"
  | "/admin/jobs"
  | "/admin/calendar"
  | "/admin/notifications"
  | "/admin/data-quality"
  | "/admin/privacy"
  | "/admin/validation"
  | "/admin/health"
  | "/admin/reports";

export function getAdminNavItems(activeHref: AdminActiveHref): PortalNavItem[] {
  return [
    { label: "Overview", href: "/admin", icon: "dashboard", active: activeHref === "/admin" },
    { label: "Users & Mentors", href: "/admin/users", icon: "users", active: activeHref === "/admin/users" },
    { label: "Import", href: "/admin/import", icon: "upload", active: activeHref === "/admin/import" },
    { label: "Risk Settings", href: "/admin/risk", icon: "settings", active: activeHref === "/admin/risk" },
    { label: "Impact", href: "/admin/impact", icon: "file", active: activeHref === "/admin/impact" },
    { label: "Notifications", href: "/admin/notifications", icon: "alert", active: activeHref === "/admin/notifications" },
    { label: "Data Quality", href: "/admin/data-quality", icon: "file", active: activeHref === "/admin/data-quality" },
    { label: "Privacy", href: "/admin/privacy", icon: "settings", active: activeHref === "/admin/privacy" },
    { label: "Validation", href: "/admin/validation", icon: "dashboard", active: activeHref === "/admin/validation" },
    { label: "Health", href: "/admin/health", icon: "alert", active: activeHref === "/admin/health" },
    { label: "Reports", href: "/admin/reports", icon: "file", active: activeHref === "/admin/reports" },
    { label: "Audit Log", href: "/admin/audit", icon: "file", active: activeHref === "/admin/audit" },
    { label: "Jobs", href: "/admin/jobs", icon: "alert", active: activeHref === "/admin/jobs" },
    { label: "Calendar", href: "/admin/calendar", icon: "calendar", active: activeHref === "/admin/calendar" },
  ];
}
