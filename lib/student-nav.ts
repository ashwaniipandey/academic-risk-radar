import type { PortalNavItem } from "@/components/portal-shell";

type StudentActiveHref =
  | "/student"
  | "/student/subjects"
  | "/student/action-plan"
  | "/student/meetings"
  | "/student/admit-card"
  | "/student/exemptions"
  | "/student/profile"
  | "/student/privacy";

export function getStudentNavItems(active: StudentActiveHref): PortalNavItem[] {
  return [
    {
      label: "Dashboard",
      href: "/student",
      icon: "dashboard",
      active: active === "/student",
    },
    {
      label: "My Subjects",
      href: "/student/subjects",
      icon: "file",
      active: active === "/student/subjects",
    },
    {
      label: "Action Plan",
      href: "/student/action-plan",
      icon: "alert",
      active: active === "/student/action-plan",
    },
    {
      label: "Meetings",
      href: "/student/meetings",
      icon: "calendar",
      active: active === "/student/meetings",
    },
    {
      label: "Admit Card",
      href: "/student/admit-card",
      icon: "file",
      active: active === "/student/admit-card",
    },
    {
      label: "Leave & OD Vault",
      href: "/student/exemptions",
      icon: "file",
      active: active === "/student/exemptions",
    },
    {
      label: "My Profile",
      href: "/student/profile",
      icon: "users",
      active: active === "/student/profile",
    },
    {
      label: "Privacy & Data",
      href: "/student/privacy",
      icon: "settings",
      active: active === "/student/privacy",
    },
  ];
}
