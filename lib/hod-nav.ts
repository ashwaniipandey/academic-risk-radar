import type { PortalNavItem } from "@/components/portal-shell";

export type HodActiveHref =
  | "/hod"
  | "/hod/heatmap"
  | "/hod/mentors"
  | "/hod/unattended"
  | "/hod/escalations"
  | "/hod/condonation"
  | "/hod/exemptions"
  | "/hod/discipline"
  | "/hod/meetings"
  | "/hod/impact"
  | "/hod/reports";

export function getHodNavItems(activeHref: HodActiveHref): PortalNavItem[] {
  return [
    {
      label: "Overview",
      href: "/hod",
      icon: "dashboard",
      active: activeHref === "/hod",
    },
    {
      label: "Heatmap",
      href: "/hod/heatmap",
      icon: "calendar",
      active: activeHref === "/hod/heatmap",
    },
    {
      label: "Mentors",
      href: "/hod/mentors",
      icon: "users",
      active: activeHref === "/hod/mentors",
    },
    {
      label: "Unattended",
      href: "/hod/unattended",
      icon: "alert",
      active: activeHref === "/hod/unattended",
    },
    {
      label: "Escalations",
      href: "/hod/escalations",
      icon: "file",
      active: activeHref === "/hod/escalations",
    },
    {
      label: "UMC & Discipline",
      href: "/hod/discipline",
      icon: "alert",
      active: activeHref === "/hod/discipline",
    },
    {
      label: "Condonation Desk",
      href: "/hod/condonation",
      icon: "file",
      active: activeHref === "/hod/condonation",
    },
    {
      label: "Exemptions & OD",
      href: "/hod/exemptions",
      icon: "file",
      active: activeHref === "/hod/exemptions",
    },
    {
      label: "Meetings",
      href: "/hod/meetings",
      icon: "calendar",
      active: activeHref === "/hod/meetings",
    },
    {
      label: "Impact",
      href: "/hod/impact",
      icon: "dashboard",
      active: activeHref === "/hod/impact",
    },
    {
      label: "Reports",
      href: "/hod/reports",
      icon: "upload",
      active: activeHref === "/hod/reports",
    },
  ];
}
