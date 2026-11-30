import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import { redirect } from "next/navigation";
import { getRoleHomePath, requireUser } from "@/lib/permissions";
import { logoutAction } from "@/app/actions/auth";
import { ChangePasswordForm } from "@/components/change-password-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function ChangePasswordContent() {
  const user = await requireUser().catch(() => null);
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md card-raised">
        <CardHeader>
          <CardTitle className="text-lg">Change Your Password</CardTitle>
          <CardDescription>
            You must set a new password (minimum 10 characters) before continuing to your portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ChangePasswordForm forced />
          <form action={logoutAction} className="pt-2 border-t border-border">
            <Button type="submit" variant="ghost" size="sm" className="w-full">
              Sign out ({getRoleHomePath(user.role).slice(1)})
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader
          label="VERIFYING PASSWORD GATE..."
          className="min-h-screen rounded-none"
        />
      }
    >
      <ChangePasswordContent />
    </Suspense>
  );
}
