"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandCubes } from "@/components/landing/brand-cubes";

function mapAuthError(code?: string): string {
  switch (code) {
    case "rate_limited":
      return "Too many failed login attempts. Please wait 15 minutes before trying again.";
    case "inactive_account":
      return "Your account is inactive. Please contact the portal administrator.";
    default:
      return "Invalid email or password.";
  }
}

const ROLE_PILLS = [
  { label: "Student", bg: "bg-[#ECF59B]" },
  { label: "Mentor", bg: "bg-[#C8B6FF]" },
  { label: "HOD", bg: "bg-[#FDE68A]" },
  { label: "Admin", bg: "bg-[#FFD6EE]" },
] as const;

export default function LoginPage() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setError(mapAuthError(result?.code));
        setLoading(false);
        return;
      }

      window.location.href = "/login";
    } catch {
      setError("Unable to sign in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* Subtle radial obsidian glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(236,245,155,0.08),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(200,182,255,0.08),transparent_45%)]"
      />

      <main className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Showcase Panel */}
        <section
          aria-label="Portal overview"
          className="hidden lg:flex flex-col justify-between bg-[#111116] border border-white/10 rounded-[32px] p-10 relative overflow-hidden"
        >
          {/* Floating glossy inline-SVG accent shape */}
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            className="pointer-events-none absolute -right-10 -bottom-10 w-52 h-52 opacity-35"
            fill="none"
          >
            <defs>
              <linearGradient id="login-accent" x1="0" y1="0" x2="180" y2="180" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ECF59B" />
                <stop offset="100%" stopColor="#C8B6FF" />
              </linearGradient>
            </defs>
            <rect x="24" y="24" width="132" height="132" rx="44" transform="rotate(-14 90 90)" fill="url(#login-accent)" />
            <rect x="42" y="42" width="76" height="24" rx="12" transform="rotate(-14 80 54)" fill="#FFFFFF" fillOpacity="0.45" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BrandCubes size="md" />
              <span className="font-display font-bold text-base text-white tracking-tight">
                Academic Risk Radar
              </span>
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#09090B] hover:bg-[#ECF59B] transition-colors px-4 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ECF59B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>

          <div className="relative z-10 my-10 space-y-4">
            <h2 className="font-display font-bold text-4xl text-white leading-tight tracking-tight">
              Early signals. Timely mentoring.
            </h2>
            <p className="text-sm text-white/60 leading-relaxed max-w-sm">
              Sign in to access your role-scoped academic early-warning workspace, mentoring plans, and privacy audit logs.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap gap-2">
            {ROLE_PILLS.map((role) => (
              <span
                key={role.label}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#09090B] ${role.bg}`}
              >
                {role.label}
              </span>
            ))}
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="bg-[#111116] border border-white/10 rounded-[32px] p-7 sm:p-10 shadow-2xl flex flex-col justify-center">
          {/* Mobile top bar */}
          <div className="lg:hidden flex items-center justify-between gap-3 mb-8 pb-4 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <BrandCubes size="sm" />
              <span className="font-display font-bold text-sm text-white">
                Academic Risk Radar
              </span>
            </div>
            <Link
              href="/"
              className="text-xs font-semibold text-white/75 hover:text-[#ECF59B] inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>

          <div className="space-y-1.5 mb-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">
              Portal Sign In
            </h1>
            <p className="text-sm text-white/60">
              Sign in with your university email and password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-sm text-rose-200"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-white/85">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="bg-[#09090B] border-white/15 text-white placeholder:text-white/35 focus-visible:border-[#ECF59B] rounded-xl h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-white/85">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="bg-[#09090B] border-white/15 text-white placeholder:text-white/35 focus-visible:border-[#ECF59B] rounded-xl h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-white/55 hover:text-white"
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold rounded-full h-11 transition-colors"
              disabled={loading}
            >
              {loading && (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {loading ? "Signing in..." : "Sign in"}
            </Button>

            <div className="text-center text-xs pt-2">
              <Link
                href="/forgot-password"
                className="text-white/60 hover:text-[#ECF59B] underline underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
