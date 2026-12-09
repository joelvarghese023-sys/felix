import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/env";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const { response, user, isAdmin } = await updateSupabaseSession(request);

  // Prevent search engines from indexing private dashboards, auth, and API endpoints
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/reset-password")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  // Server-side route protection for /admin (excluding /admin/setup bootstrap page)
  if (pathname.startsWith("/admin") && pathname !== "/admin/setup") {
    if (!isSupabaseConfigured()) {
      // Allow /admin/setup or show config warning on /admin only in unconfigured local preview?
      // Better: redirect unauthenticated requests to /login cleanly so authorization is strict.
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      loginUrl.searchParams.set("reason", "admin_auth_required");
      return NextResponse.redirect(loginUrl);
    }

    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (!isAdmin) {
      return NextResponse.redirect(new URL("/?error=forbidden", request.url));
    }
  }

  // Server-side route protection for /account
  if (pathname.startsWith("/account")) {
    if (!isSupabaseConfigured() || !user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/.*|manifest\\.webmanifest|sw\\.js).*)",
  ],
};
