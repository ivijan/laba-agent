import "server-only";
import { createClient } from "@supabase/supabase-js";

// To połączenie z kluczem secret służy wyłącznie do wspólnej tabeli briefings. Nie używać do rozmów, wiadomości ani profili.
export function createBriefingsClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("Brak zmiennej NEXT_PUBLIC_SUPABASE_URL.");
  if (!secret) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
