import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isWaitlistOnlyMode } from "@/lib/launch-mode";

const allowedPaths = new Set([
  "/early-access",
  "/api/early-access",
  "/api/health",
  "/favicon.ico",
]);

function isStaticAsset(pathname: string) {
  return pathname.startsWith("/_next") || pathname.startsWith("/images") || pathname.startsWith("/icons") || pathname.endsWith(".png") || pathname.endsWith(".jpg") || pathname.endsWith(".jpeg") || pathname.endsWith(".svg") || pathname.endsWith(".webp") || pathname.endsWith(".css") || pathname.endsWith(".js");
}

export function middleware(request: NextRequest) {
  if (!isWaitlistOnlyMode()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (allowedPaths.has(pathname) || isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = "/early-access";
  redirectUrl.search = "";

  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/((?!.*\\..*).*)", "/api/:path*"]
};
