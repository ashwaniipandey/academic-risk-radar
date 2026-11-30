"use client";

import * as React from "react";
import Link from "next/link";
import { RadarLoader } from "@/components/ui/radar-loader";
import { useParams } from "next/navigation";
import { setPasswordWithTokenAction } from "@/app/set-password/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandCubes } from "@/components/landing/brand-cubes";

function SetPasswordForm() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await setPasswordWithTokenAction({
      token,
      password,
      confirmPassword,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(true);
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white relative overflow-hidden flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(236,245,155,0.07),transparent_50%)]"
      />
      <div className="relative z-10 w-full max-w-md bg-[#111116] border border-white/10 rounded-[28px] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-2.5">
          <BrandCubes size="sm" />
          <span className="font-display font-bold text-sm text-white">
            Academic Risk Radar
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-bold text-white">
            Set Your Password
          </h1>
          <p className="text-sm text-white/60">
            Choose a password of at least 8 characters for your Academic Risk Radar account.
          </p>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 p-3 text-sm text-emerald-300">
              Your password has been updated. You can now sign in.
            </p>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold h-11 text-sm transition-colors"
            >
              Go to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-white/85">
                New Password
              </Label>
              <Input
                id="password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="bg-[#09090B] border-white/15 text-white focus-visible:border-[#ECF59B] rounded-xl h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-white/85">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                className="bg-[#09090B] border-white/15 text-white focus-visible:border-[#ECF59B] rounded-xl h-11"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-300">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="w-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold rounded-full h-11 transition-colors"
              disabled={loading}
            >
              {loading ? "Saving..." : "Set password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <RadarLoader
          label="VERIFYING INVITE TOKEN..."
          className="min-h-screen rounded-none"
        />
      }
    >
      <SetPasswordForm />
    </React.Suspense>
  );
}
