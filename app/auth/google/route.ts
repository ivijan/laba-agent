import { NextResponse, type NextRequest } from "next/server";
import { safeInternalPath } from "@/lib/auth-redirect";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const next = safeInternalPath(request.nextUrl.searchParams.get("next"));
  const callbackUrl = new URL("/auth/callback", request.url);
  callbackUrl.searchParams.set("next", next);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl.toString() },
    });
    if (!error && data.url) return NextResponse.redirect(data.url);
  } catch {
    // Wracamy do formularza z ogólnym komunikatem, bez ujawniania szczegółów Auth.
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("error", "google");
  if (next !== "/") loginUrl.searchParams.set("next", next);
  return NextResponse.redirect(loginUrl);
}
