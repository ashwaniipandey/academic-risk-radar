import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-none">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              403 Forbidden
            </span>
          </div>
          <CardTitle className="text-lg">Access Denied</CardTitle>
          <CardDescription>
            You do not have permission to view this portal area.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Link href="/login" className={buttonVariants()}>
            Return to Portal
          </Link>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Home
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
