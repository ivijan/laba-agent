const secret = process.env.CRON_SECRET;
const production = process.argv.includes("--prod");
const baseUrl = production ? process.env.APP_URL : "http://localhost:3000";
if (!secret) {
  console.error("Brak zmiennej CRON_SECRET w .env.local.");
  process.exitCode = 1;
} else if (!baseUrl) {
  console.error("Brak zmiennej APP_URL w .env.local.");
  process.exitCode = 1;
} else {
  try {
    const parsedUrl = new URL(baseUrl);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
      throw new Error("Nieprawidłowy adres APP_URL.");
    }
    const endpoint = new URL("/api/cron/morning", parsedUrl);
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(70_000),
    });
    const body = await response.json().catch(() => null);
    console.log(`Status odpowiedzi: ${response.status}`);
    if (body?.briefing?.content) console.log(body.briefing.content);
    else console.log(body?.error ?? "Serwer zwrócił nieoczekiwaną odpowiedź.");
  } catch {
    console.error(production
      ? "Nie udało się połączyć z aplikacją pod adresem APP_URL. Sprawdź adres i dostępność wdrożenia."
      : "Nie udało się połączyć z serwerem pod adresem http://localhost:3000. Uruchom aplikację i spróbuj ponownie.");
    process.exitCode = 1;
  }
}
