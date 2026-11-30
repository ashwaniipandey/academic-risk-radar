import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@/auth";
import { getRoleHomePath } from "@/lib/permissions";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingContent } from "@/components/landing/landing-content";

async function AuthAwareNavbar() {
  await connection();
  const session = await auth();
  const role = session?.user?.role;
  if (role) {
    return (
      <LandingNavbar
        ctaHref={getRoleHomePath(role)}
        ctaLabel="Go to my dashboard"
      />
    );
  }
  return <LandingNavbar ctaHref="/login" ctaLabel="Login" />;
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Suspense fallback={<LandingNavbar ctaHref="/login" ctaLabel="Login" />}>
        <AuthAwareNavbar />
      </Suspense>
      <LandingContent />
    </div>
  );
}
