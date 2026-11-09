import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic gate for the private CRM. It only checks that a session cookie
 * is present, to avoid rendering CRM pages for anonymous visitors. It is NOT
 * the security boundary: every CRM page, Server Action and Route Handler
 * verifies the session against the database (src/lib/server/auth/dal.ts).
 */
const COOKIES = ["__Host-webly_crm", "webly_crm"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/crm/login";
  const hasSession = COOKIES.some((c) => request.cookies.has(c));

  if (!isLogin && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/crm/login";
    url.search = "";
    return withPrivateHeaders(NextResponse.redirect(url));
  }
  return withPrivateHeaders(NextResponse.next());
}

function withPrivateHeaders(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  matcher: ["/crm", "/crm/:path*"],
};
