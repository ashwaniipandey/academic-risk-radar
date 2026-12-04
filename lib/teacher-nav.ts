import type { PortalNavItem } from "@/components/portal-shell";

export type TeacherNavHref =
  | "/teacher"
  | "/teacher/classes"
  | "/teacher/students"
  | "/teacher/discipline"
  | "/teacher/exemptions"
  | "/teacher/tasks-notes";

export function getTeacherNavItems(activeHref: TeacherNavHref): PortalNavItem[] {
  return [
    {
      label: "Overview",
      href: "/teacher",
      icon: "dashboard",
      active: activeHref === "/teacher",
    },
    {
      label: "My Classes",
      href: "/teacher/classes",
      icon: "calendar",
      active: activeHref === "/teacher/classes",
    },
    {
      label: "Students",
      href: "/teacher/students",
      icon: "users",
      active: activeHref === "/teacher/students",
    },
    {
      label: "UMC & Discipline",
      href: "/teacher/discipline",
      icon: "alert",
      active: activeHref === "/teacher/discipline",
    },
    {
      label: "Exemptions & OD",
      href: "/teacher/exemptions",
      icon: "file",
      active: activeHref === "/teacher/exemptions",
    },
    {
      label: "Tasks & Notes",
      href: "/teacher/tasks-notes",
      icon: "file",
      active: activeHref === "/teacher/tasks-notes",
    },
  ];
}
