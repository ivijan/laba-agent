import { getAuthenticatedContext } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { createAuthAdminClient, createSecurityClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAuthenticatedContext();
  if (!context) return Response.json({ error: "Wymagane zalogowanie." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const actorEmail = context.user.email ?? "";
  if (!isAdministrator(actorEmail)) return Response.json({ error: "Brak dostępu." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin || new URL(request.url).origin !== requestOrigin) return Response.json({ error: "Nieprawidłowe źródło żądania." }, { status: 403 });

  const { id } = await params;
  if (!UUID.test(id)) return Response.json({ error: "Nieprawidłowy identyfikator konta." }, { status: 400 });
  let action: unknown;
  try { action = (await request.json() as { action?: unknown }).action; } catch { return Response.json({ error: "Nieprawidłowe żądanie." }, { status: 400 }); }
  if (action !== "ban" && action !== "unban") return Response.json({ error: "Nieznana akcja." }, { status: 400 });

  const authAdmin = createAuthAdminClient();
  const { data, error } = await authAdmin.auth.admin.getUserById(id);
  if (error || !data.user) return Response.json({ error: "Nie znaleziono konta." }, { status: 404 });
  const targetEmail = data.user.email ?? "";
  if (data.user.id === context.user.id || isAdministrator(targetEmail)) {
    return Response.json({ error: "Nie można zmienić stanu własnego konta ani konta administratora." }, { status: 403 });
  }
  const wasBanned = Boolean(data.user.banned_until && Date.parse(data.user.banned_until) > Date.now());
  if (wasBanned === (action === "ban")) return Response.json({ error: "Konto ma już taki stan." }, { status: 409 });
  const { error: updateError } = await authAdmin.auth.admin.updateUserById(id, { ban_duration: action === "ban" ? "876000h" : "none" });
  if (updateError) return Response.json({ error: "Supabase nie zmienił stanu konta." }, { status: 502 });
  const kind = action === "ban" ? "konto zablokowane" : "konto odblokowane";
  const { error: logError } = await createSecurityClient().from("security_events").insert({
    user_id: data.user.id, user_email: targetEmail || null, kind,
    reason: `Administrator ${actorEmail} ${action === "ban" ? "zablokował" : "odblokował"} konto ${targetEmail || data.user.id}.`,
  });
  if (logError) {
    const remainingHours = data.user.banned_until ? Math.max(1, Math.ceil((Date.parse(data.user.banned_until) - Date.now()) / 3_600_000)) : 0;
    const { error: rollbackError } = await authAdmin.auth.admin.updateUserById(id, { ban_duration: wasBanned ? `${remainingHours}h` : "none" });
    return Response.json({ error: rollbackError ? "Nie udało się zapisać zdarzenia ani przywrócić stanu konta. Sprawdź konto w Supabase Auth." : "Nie udało się zapisać zdarzenia. Przywróciłem poprzedni stan konta." }, { status: 500 });
  }
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
