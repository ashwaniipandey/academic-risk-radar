import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#111116] border border-white/10 rounded-[28px] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[#ECF59B]">
            <FileQuestion className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-mono font-semibold uppercase tracking-wider">
              404 Not Found
            </span>
          </div>
          <h1 className="font-display text-xl font-bold text-white">
            Page Not Found
          </h1>
          <p className="text-sm text-white/60">
            The page you requested does not exist or may have been moved.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-[#ECF59B] hover:bg-white text-[#09090B] font-semibold px-5 py-2.5 text-sm transition-colors"
          >
            Return to Portal
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-[#181820] hover:bg-white/10 text-white font-medium px-5 py-2.5 text-sm transition-colors"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
