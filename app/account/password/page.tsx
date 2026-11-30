import { Suspense } from "react";
import { RadarLoader } from "@/components/ui/radar-loader";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRoleHomePath, requireUser } from "@/lib/permissions";
import { ChangePasswordForm } from "@/components/change-password-form";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function AccountPasswordContent() {
  const user = await requireUser().catch(() => null);
  if (!user) {
    redirect("/login");
  }

  const homeHref = getRoleHomePath(user.role);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md card-raised">
        <CardHeader>
          <CardTitle className="text-lg">Change Password</CardTitle>
          <CardDescription>
            Choose a new password of at least 10 characters that differs from your current password.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ChangePasswordForm />
          <Link
            href={homeHref}
            className={buttonVariants({ variant: "outline", className: "w-full" })}
          >
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AccountPasswordPage() {
  return (
    <Suspense
      fallback={
        <RadarLoader
          label="PREPARING SECURITY SETTINGS..."
          className="min-h-screen rounded-none"
        />
      }
    >
      <AccountPasswordContent />
    </Suspense>
  );
}
