import "server-only";
import { createClient } from "@supabase/supabase-js";

// Połączenia z kluczem secret służą wyłącznie do briefings, api_usage i security_events.
export function createBriefingsClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("Brak zmiennej NEXT_PUBLIC_SUPABASE_URL.");
  if (!secret) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function createUsageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("Brak zmiennej NEXT_PUBLIC_SUPABASE_URL.");
  if (!secret) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function createSecurityClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("Brak zmiennej NEXT_PUBLIC_SUPABASE_URL.");
  if (!secret) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function createAuthAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url) throw new Error("Brak zmiennej NEXT_PUBLIC_SUPABASE_URL.");
  if (!secret) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
