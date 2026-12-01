import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return error || !user ? null : { supabase, user };
}

export type AuthenticatedContext = NonNullable<Awaited<ReturnType<typeof getAuthenticatedContext>>>;

export async function getAuthenticatedUser() {
  const context = await getAuthenticatedContext();
  return context?.user ?? null;
}
