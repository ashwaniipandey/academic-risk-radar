"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#111116] border border-white/10 rounded-[28px] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-mono font-semibold uppercase tracking-wider">
              Unexpected Error
            </span>
          </div>
          <h1 className="font-display text-xl font-bold text-white">
            Something went wrong
          </h1>
          <p className="text-sm text-white/60">
            We could not complete this request. Please try again or return to the
            portal home page.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold px-5 h-10"
          >
            <RotateCcw className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Try Again
          </Button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#181820] hover:bg-white/10 text-white font-medium px-5 h-10 text-sm transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
