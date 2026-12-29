import "server-only";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";

export async function getAdminPageAccess(path: string) {
  const user = await getAuthenticatedUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  return { user, allowed: isAdministrator(user.email) };
}
