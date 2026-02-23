import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  // DEMO MODE: Bypass all server-side checks.
  // We rely on client-side checks in page.tsx for the demo experience.
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder items (images, etc)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};