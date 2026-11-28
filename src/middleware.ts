import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

const PROTECTED = ["/create", "/cart", "/checkout", "/orders", "/messages", "/notifications", "/wallet", "/settings", "/dashboard", "/seller"];
const GUEST_ONLY = ["/login", "/register"];

/**
 * Coarse gate based on a valid signed session cookie. Fine-grained authorization
 * (roles, ownership, revoked sessions) is enforced again on the server for every page and API call.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (!session && PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (session && GUEST_ONLY.includes(pathname)) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
