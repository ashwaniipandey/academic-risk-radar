import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-none">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            <FileQuestion className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              404 Not Found
            </span>
          </div>
          <CardTitle className="text-lg">Page Not Found</CardTitle>
          <CardDescription>
            The page you requested does not exist or may have been moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Link href="/" className={buttonVariants()}>
            Return to Portal
          </Link>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Sign In
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
