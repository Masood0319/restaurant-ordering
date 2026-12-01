import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/jwt.js";

const AREA_ROLES = {
  "/admin": "admin",
  "/staff": "staff",
  "/customer": "customer",
};

function homeFor(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "staff") return "/staff/dashboard";
  return "/customer/dashboard";
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  const area = Object.keys(AREA_ROLES).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!area) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);

  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (payload.role !== AREA_ROLES[area]) {
    const target = new URL(homeFor(payload.role), request.url);
    return NextResponse.redirect(target);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/staff/:path*", "/customer/:path*"],
};
