import type { PortalNavItem } from "@/components/portal-shell";

export function getMentorNavItems(
  activeHref: "/mentor" | "/mentor/students" | "/mentor/interventions" | "/mentor/meetings"
): PortalNavItem[] {
  return [
    {
      label: "Dashboard",
      href: "/mentor",
      icon: "dashboard",
      active: activeHref === "/mentor",
    },
    {
      label: "My Students",
      href: "/mentor/students",
      icon: "users",
      active: activeHref === "/mentor/students",
    },
    {
      label: "Interventions",
      href: "/mentor/interventions",
      icon: "alert",
      active: activeHref === "/mentor/interventions",
    },
    {
      label: "Meetings",
      href: "/mentor/meetings",
      icon: "calendar",
      active: activeHref === "/mentor/meetings",
    },
    { label: "Escalations", href: "#", icon: "file", disabled: true },
  ];
}
