import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeInternalPath } from "@/lib/auth-redirect";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const isLoginPage = request.nextUrl.pathname === "/login";
  const isPublicHome = request.nextUrl.pathname === "/";
  const isPublicReel = request.nextUrl.pathname === "/rolka";
  const isPublicPresentation = request.nextUrl.pathname === "/prezentacja";
  const isAuthFlow = request.nextUrl.pathname === "/auth/google" || request.nextUrl.pathname === "/auth/callback";
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  if (!claims && !isLoginPage && !isPublicHome && !isPublicReel && !isPublicPresentation && !isAuthFlow) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }
  if (claims && isLoginPage && !request.nextUrl.searchParams.has("error")) {
    const url = new URL(safeInternalPath(request.nextUrl.searchParams.get("next")), request.nextUrl.origin);
    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
    return redirectResponse;
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|manifest\\.webmanifest$|opengraph-image(?:\\.png)?$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
