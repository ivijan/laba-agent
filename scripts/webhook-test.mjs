const secret = process.env.WEBHOOK_SECRET;
if (!secret) {
  console.error("Brak zmiennej WEBHOOK_SECRET w .env.local.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch("http://localhost:3000/api/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify({
        event_id: "evt-101",
        type: "nowa_opinia",
        data: {
          klient: "Irena Sowa",
          ocena: 2,
          tresc: "Kurs był ciekawy, ale kubek pękł po tygodniu i nikt nie odpisał na moją reklamację.",
        },
      }),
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
