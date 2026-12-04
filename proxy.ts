import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const ROLE_ROUTE_PREFIXES: Array<{ prefix: string; role: Role }> = [
  { prefix: "/student", role: "STUDENT" },
  { prefix: "/mentor", role: "MENTOR" },
  { prefix: "/teacher", role: "TEACHER" },
  { prefix: "/hod", role: "HOD" },
  { prefix: "/admin", role: "ADMIN" },
];

function getRoleHome(role: Role): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "MENTOR":
      return "/mentor";
    case "TEACHER":
      return "/teacher";
    case "HOD":
      return "/hod";
    case "ADMIN":
      return "/admin";
  }
}

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  // Public tamper-proof parent advisory links bypass auth & password redirects
  if (pathname === "/parent" || pathname.startsWith("/parent/")) {
    return NextResponse.next();
  }

  if (user?.id && user.mustChangePassword) {
    if (pathname !== "/change-password") {
      return NextResponse.redirect(new URL("/change-password", req.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/change-password") {
    if (!user?.id || !user.role) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.redirect(new URL(getRoleHome(user.role), req.url));
  }

  if (pathname === "/account" || pathname.startsWith("/account/")) {
    if (!user?.id || !user.role) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (user?.role) {
      return NextResponse.redirect(new URL(getRoleHome(user.role), req.url));
    }
    return NextResponse.next();
  }

  const matchedArea = ROLE_ROUTE_PREFIXES.find(
    (area) => pathname === area.prefix || pathname.startsWith(`${area.prefix}/`)
  );

  if (matchedArea) {
    if (!user?.id || !user.role) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (user.role !== matchedArea.role) {
      return NextResponse.rewrite(new URL("/403", req.url), { status: 403 });
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
