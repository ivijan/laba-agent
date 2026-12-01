import { NextResponse, type NextRequest } from "next/server";
import { safeInternalPath } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeInternalPath(searchParams.get("next"));
  const code = searchParams.get("code");
  const providerError = searchParams.has("error") || searchParams.has("error_description");

  if (code && !providerError) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(next, origin));
    } catch {
      // Kod błędu nie trafia do adresu ani do treści odpowiedzi.
    }
  }

  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", "google");
  if (next !== "/") loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}
