const secret = process.env.CRON_SECRET;
if (!secret) {
  console.error("Brak zmiennej CRON_SECRET w .env.local.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch("http://localhost:3000/api/cron/morning", {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(70_000),
    });
    const body = await response.json().catch(() => null);
    console.log(`Status odpowiedzi: ${response.status}`);
    if (body?.briefing?.content) console.log(body.briefing.content);
    else console.log(body?.error ?? "Serwer zwrócił nieoczekiwaną odpowiedź.");
  } catch {
    console.error("Nie udało się połączyć z serwerem pod adresem http://localhost:3000. Uruchom aplikację i spróbuj ponownie.");
    process.exitCode = 1;
  }
}
