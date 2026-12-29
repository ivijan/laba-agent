"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

function safeReturnPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  try {
    const target = new URL(value, window.location.origin);
    return target.origin === window.location.origin
      ? `${target.pathname}${target.search}${target.hash}`
      : "/";
  } catch {
    return "/";
  }
}

function errorMessage(message: string) {
  const text = message.toLowerCase();
  if (text.includes("already registered") || text.includes("already exists") || text.includes("user already")) return "Konto z tym adresem e-mail już istnieje.";
  if (text.includes("invalid login credentials") || text.includes("invalid password") || text.includes("email not confirmed")) return "Nieprawidłowy e-mail lub hasło.";
  if (text.includes("password") && (text.includes("8") || text.includes("short") || text.includes("least"))) return "Hasło musi mieć co najmniej 8 znaków.";
  return "Nie udało się wykonać tej czynności. Sprawdź dane i spróbuj ponownie.";
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") setMode("signup");
    if (params.get("error") === "google") {
      setError("Logowanie przez Google zostało anulowane albo się nie powiodło. Spróbuj ponownie.");
    }
  }, []);

  function startGoogleSignIn() {
    setError("");
    setNotice("");
    setBusy(true);
    const next = safeReturnPath(new URLSearchParams(window.location.search).get("next"));
    window.location.assign(`/auth/google?next=${encodeURIComponent(next)}`);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (password.length < 8) {
      setError("Hasło musi mieć co najmniej 8 znaków.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const next = safeReturnPath(new URLSearchParams(window.location.search).get("next"));
      const result = mode === "signin"
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
          });
      if (result.error) {
        setError(errorMessage(result.error.message));
        return;
      }
      if (mode === "signup" && result.data.user?.identities?.length === 0) {
        setError("Konto z tym adresem e-mail już istnieje.");
        return;
      }
      if (mode === "signup" && !result.data.session) {
        setNotice("Konto utworzone. Potwierdź adres e-mail, korzystając z wiadomości od Supabase, a potem zaloguj się.");
        return;
      }
      router.replace(safeReturnPath(next));
      router.refresh();
    } catch {
      setError("Nie udało się połączyć. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app">
      <section className="card auth-card">
        <div className="brand auth-brand">
          <span className="brand-mark" aria-hidden="true">DG</span>
          <div className="brand-copy"><h1>Doradca sklepu z grami</h1><p className="chat-intro">Zaloguj się, aby dobrać grę lub akcesorium.</p></div>
        </div>
        <div className="auth-tabs" role="tablist" aria-label="Logowanie i rejestracja">
          <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>Zaloguj się</button>
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "auth-tab active" : "auth-tab"} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Załóż konto</button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="auth-email">E-mail</label>
          <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="auth-password">Hasło</label>
          <input id="auth-password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required value={password} onChange={(event) => setPassword(event.target.value)} />
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="muted" role="status">{notice}</p>}
          <button type="submit" disabled={busy}>{busy ? "Chwileczkę…" : mode === "signin" ? "Zaloguj się" : "Załóż konto"}</button>
        </form>
        <div className="auth-divider" aria-hidden="true"><span>albo</span></div>
        <button type="button" className="auth-google" onClick={startGoogleSignIn} disabled={busy}>
          {busy ? "Chwileczkę…" : "Zaloguj przez Google"}
        </button>
      </section>
    </main>
  );
}
