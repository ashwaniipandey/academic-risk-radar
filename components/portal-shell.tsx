"use client";

import * as React from "react";
import Link from "next/link";
import type { Role } from "@prisma/client";
import {
  Calendar,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertBell } from "@/components/alert-bell";
import { BrandCubes } from "@/components/landing/brand-cubes";
import type { MentorAlertItem } from "@/lib/mentor/queries";
import type { StudentAlertItem } from "@/lib/student/queries";
import type { HeaderAlertItem } from "@/app/actions/alerts";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

export type NavIconName =
  | "dashboard"
  | "users"
  | "alert"
  | "file"
  | "settings"
  | "upload"
  | "calendar";

export interface PortalNavItem {
  label: string;
  href: string;
  icon: NavIconName;
  active?: boolean;
  disabled?: boolean;
}

const ICONS: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  users: Users,
  alert: ShieldAlert,
  file: FileText,
  settings: Settings,
  upload: Upload,
  calendar: Calendar,
};

const ROLE_BADGE_CLASS: Record<Role, string> = {
  STUDENT: "bg-[#ECF59B] text-[#09090B]",
  MENTOR: "bg-[#C8B6FF] text-[#09090B]",
  TEACHER: "bg-[#86EFAC] text-[#09090B]",
  HOD: "bg-[#FDE68A] text-[#09090B]",
  ADMIN: "bg-[#FFD6EE] text-[#09090B]",
};

interface PortalShellProps {
  userName: string;
  role: Role;
  navItems: PortalNavItem[];
  title?: string;
  alerts?: MentorAlertItem[];
  studentAlerts?: StudentAlertItem[];
  children: React.ReactNode;
}

export function PortalShell({
  userName,
  role,
  navItems,
  title = "Academic Risk Radar",
  alerts,
  studentAlerts,
  children,
}: PortalShellProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F8F8FA] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-white/10 bg-[#0E0E13] text-[#F8F8FA] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-display font-bold text-sm tracking-tight text-white"
          >
            <BrandCubes size="sm" />
            <span className="truncate">Academic Risk Radar</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-white/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide",
              ROLE_BADGE_CLASS[role]
            )}
          >
            {role}
          </span>
          <span className="text-[11px] text-white/50 truncate">{userName}</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            if (item.disabled) {
              return (
                <span
                  key={item.label}
                  aria-disabled="true"
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-white/30 cursor-not-allowed select-none"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-[10px] uppercase tracking-wider">
                    Soon
                  </span>
                </span>
              );
            }
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  item.active
                    ? "bg-[#ECF59B] text-[#09090B] font-semibold shadow-[0_0_20px_rgba(236,245,155,0.18)]"
                    : "text-white/65 font-medium hover:text-white hover:bg-white/[0.06]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-white/50">
          Signed in as{" "}
          <span className="font-semibold text-white/85">{role}</span>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#09090B]/85 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden rounded-full border-white/10 bg-[#131318] hover:bg-white/10 text-white"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-white truncate">
                {title}
              </h1>
              <p className="text-xs text-white/50 hidden sm:block truncate">
                {userName} · {role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <AlertBell
              role={role}
              initialAlerts={
                alerts
                  ? alerts
                  : studentAlerts
                    ? studentAlerts.map(
                        (a): HeaderAlertItem => ({
                          id: a.id,
                          studentId: "",
                          studentName: "",
                          message: a.message,
                          createdAt: a.createdAt,
                        })
                      )
                    : undefined
              }
            />
            {role === "STUDENT" && (
              <Link
                href="/student/profile"
                title="My Profile"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-[#131318] hover:bg-white/10 px-3 text-xs font-medium text-white/85 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
              >
                <Users className="h-3.5 w-3.5 text-[#ECF59B]" aria-hidden="true" />
                <span className="hidden sm:inline">My Profile</span>
              </Link>
            )}
            <Link
              href="/account/password"
              title="Change password"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-[#131318] hover:bg-white/10 px-3 text-xs font-medium text-white/85 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Change password</span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-[#131318] hover:bg-white/10 px-3 text-xs font-medium text-white/85 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
