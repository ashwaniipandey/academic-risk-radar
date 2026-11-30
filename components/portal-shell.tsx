"use client";

import * as React from "react";
import Link from "next/link";
import type { Role } from "@prisma/client";
import {
  Calendar,
  FileText,
  GraduationCap,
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
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AlertBell } from "@/components/alert-bell";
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
    <div className="min-h-screen bg-background text-foreground flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground flex flex-col shadow-[var(--shadow-sm)] transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-14 px-4 border-b border-sidebar-border flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-semibold text-sm tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Academic Risk Radar</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            if (item.disabled) {
              return (
                <span
                  key={item.label}
                  aria-disabled="true"
                  className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-muted-foreground/60 cursor-not-allowed select-none"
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
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  item.active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border text-xs text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{role}</span>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border bg-card px-4 lg:px-6 flex items-center justify-between gap-4 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">{title}</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {userName} · {role}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
            <ThemeToggle />
            <Link
              href="/account/password"
              className={buttonVariants({ variant: "outline", size: "sm" })}
              title="Change password"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Change password</span>
            </Link>
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </Button>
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
