"use client";

import * as React from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/app/forgot-password/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandCubes } from "@/components/landing/brand-cubes";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    const res = await requestPasswordResetAction(email);
    setLoading(false);
    if (res.ok) {
      setMessage(res.message);
    } else {
      setError(res.error);
    }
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
            Forgot Password
          </h1>
          <p className="text-sm text-white/60">
            Enter your portal email address and we will send a single-use reset link valid for 1 hour.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-white/85">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              placeholder="you@university.edu"
              className="bg-[#09090B] border-white/15 text-white placeholder:text-white/35 focus-visible:border-[#ECF59B] rounded-xl h-11"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-300">
              {error}
            </p>
          )}
          {message && (
            <p
              role="status"
              className="rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white/90"
            >
              {message}
            </p>
          )}

          <Button
            type="submit"
            className="w-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold rounded-full h-11 transition-colors"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send reset link"}
          </Button>

          <div className="text-center text-xs pt-1">
            <Link
              href="/login"
              className="underline text-white/60 hover:text-[#ECF59B]"
            >
              Back to login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
