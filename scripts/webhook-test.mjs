const secret = process.env.WEBHOOK_SECRET;
const badSecret = process.argv.includes("--bad-secret");
const badData = process.argv.includes("--bad-data");
if (!secret) {
  console.error("Brak zmiennej WEBHOOK_SECRET w .env.local.");
  process.exitCode = 1;
} else {
  try {
    const response = await fetch("http://localhost:3000/api/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${badSecret ? (secret === "invalid-test-secret" ? "different-invalid-test-secret" : "invalid-test-secret") : secret}`,
      },
      body: JSON.stringify({
        event_id: "evt-101",
        ...(!badData ? { type: "nowa_opinia" } : {}),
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
    if (!badSecret && !badData) {
      if (body?.duplicate) console.log(body.message ?? "To zdarzenie jest powtórką.");
      else if (body?.briefing?.content) console.log(body.briefing.content);
      else console.log(body?.error ?? "Serwer zwrócił nieoczekiwaną odpowiedź.");
    }
  } catch {
    console.error("Nie udało się połączyć z serwerem pod adresem http://localhost:3000. Uruchom aplikację i spróbuj ponownie.");
    process.exitCode = 1;
  }
}
