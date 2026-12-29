import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAuthAdminClient } from "@/lib/supabase/admin";

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  try {
    const { data, error: adminError } = await createAuthAdminClient().auth.admin.getUserById(user.id);
    if (adminError || !data.user) return null;
    if (data.user.banned_until && Date.parse(data.user.banned_until) > Date.now()) return null;
  } catch {
    return null;
  }
  return { supabase, user };
}

export type AuthenticatedContext = NonNullable<Awaited<ReturnType<typeof getAuthenticatedContext>>>;

export async function getAuthenticatedUser() {
  const context = await getAuthenticatedContext();
  return context?.user ?? null;
}
