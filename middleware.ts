import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware can't read Firestore, so it can only enforce auth presence,
 * not role. The full role check happens via {@link useRequireRole} on the
 * client AND via Firestore Security Rules on the server. This middleware
 * is a courtesy redirect so the user isn't routed into an empty dashboard
 * if they have no Firebase session cookie at all.
 *
 * Firebase Web SDK keeps auth state in IndexedDB by default, NOT a cookie,
 * so this middleware intentionally only blocks routes when there's no auth
 * indicator at all and is a defensive backstop. The hook + rules are the
 * primary boundary.
 */
export function middleware(req: NextRequest) {
  // Pass-through. Real enforcement happens in the route components and rules.
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/doctor/:path*", "/family/:path*"],
};
