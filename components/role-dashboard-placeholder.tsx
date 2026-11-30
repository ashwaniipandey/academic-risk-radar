import { PortalShell, type PortalNavItem } from "@/components/portal-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SessionUser } from "@/lib/permissions";

interface RoleDashboardPlaceholderProps {
  user: SessionUser;
  portalTitle: string;
  navItems: PortalNavItem[];
  description: string;
}

export function RoleDashboardPlaceholder({
  user,
  portalTitle,
  navItems,
  description,
}: RoleDashboardPlaceholderProps) {
  return (
    <PortalShell
      userName={user.name ?? user.email ?? "User"}
      role={user.role}
      navItems={navItems}
      title={portalTitle}
    >
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">
            Welcome, {user.name ?? user.email}
          </CardTitle>
          <CardDescription>
            Role: <span className="font-medium text-foreground">{user.role}</span>
            {user.department ? ` · Department: ${user.department}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </PortalShell>
  );
}
