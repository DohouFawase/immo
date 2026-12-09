import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = process.env.NEXT_PUBLIC_SESSION_COOKIE || "laravel-session";
const ROLE_COOKIE = "immogest_role";
const validRoles = new Set([
  "owner",
  "agent",
  "broker",
  "developer",
  "tenant",
]);

function roleCanVisit(role: string, pathname: string): boolean {
  if (pathname.startsWith("/dashboard/prospects") || pathname.startsWith("/dashboard/commissions")) {
    return role === "broker";
  }
  if (pathname.startsWith("/dashboard/loyers")) return role === "tenant";
  if (pathname.startsWith("/dashboard/baux")) return role === "agent" || role === "broker";
  if (pathname.startsWith("/dashboard/clients")) return role === "agent" || role === "owner" || role === "developer";
  if (pathname.startsWith("/dashboard/locations")) return role === "owner" || role === "developer";
  if (pathname.startsWith("/dashboard/demandes")) return role !== "tenant" && role !== "broker";
  if (role === "tenant" && pathname.startsWith("/dashboard/")) {
    return [
      "/dashboard",
      "/dashboard/visites",
      "/dashboard/messages",
      "/dashboard/documents",
      "/dashboard/notifications",
      "/dashboard/profil",
      "/dashboard/parametres",
    ].some((path) => pathname === path || pathname.startsWith(`${path}/`));
  }
  return true;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const role = request.cookies.get(ROLE_COOKIE)?.value ?? "";

  if (pathname === "/logout") {
    const response = NextResponse.redirect(new URL("/login", request.url));
    response.cookies.delete(SESSION_COOKIE);
    response.cookies.delete(ROLE_COOKIE);
    return response;
  }

  if (pathname.startsWith("/dashboard")) {
    if (!hasSession || !validRoles.has(role)) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    if (!roleCanVisit(role, pathname)) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  if ((pathname === "/login" || pathname === "/register") && hasSession && validRoles.has(role)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/logout"],
};
