import type { PortalNavItem } from "@/components/portal-shell";

type StudentActiveHref =
  | "/student"
  | "/student/subjects"
  | "/student/action-plan"
  | "/student/meetings"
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
      label: "Privacy & Data",
      href: "/student/privacy",
      icon: "settings",
      active: active === "/student/privacy",
    },
  ];
}
