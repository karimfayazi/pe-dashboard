import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookieName, verifyTokenEdge } from "@/lib/jwt";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookieName = getSessionCookieName();
  const token = request.cookies.get(cookieName)?.value;

  if (pathname.startsWith("/dashboard") || pathname.startsWith("/dashboard-v1")) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    const payload = await verifyTokenEdge(token);
    if (!payload) {
      const res = NextResponse.redirect(new URL("/login", request.url));
      res.cookies.delete(cookieName);
      return res;
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/dashboard-v1", "/dashboard-v1/:path*"],
};
