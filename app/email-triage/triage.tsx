"use client";

import { useState } from "react";
import Link from "next/link";

type TriageResult = {
  sender: string;
  subject: string;
  category: string;
  priority: string;
  reasoning: string;
  draft: string;
  sourceTitle: string | null;
  missingInfo: string | null;
};
type TriageCard = { result?: TriageResult; error?: string };

export default function EmailTriage() {
  const [text, setText] = useState("");
  const [cards, setCards] = useState<TriageCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);

  async function sortEmails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCards([]);
    try {
      const response = await fetch("/api/email-triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: text }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się posortować maili.");
      const priorityRank: Record<string, number> = { wysoki: 0, średni: 1, niski: 2 };
      setCards((data.results as TriageCard[])
        .map((card, originalIndex) => ({ card, originalIndex }))
        .sort((a, b) => priorityRank[a.card.result?.priority ?? ""] - priorityRank[b.card.result?.priority ?? ""] || a.originalIndex - b.originalIndex)
        .map(({ card }) => card));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Nie udało się połączyć z agentem.");
    } finally {
      setBusy(false);
    }
  }

  async function copyDraft(draft: string, index: number) {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(index);
      window.setTimeout(() => setCopied((current) => current === index ? null : current), 1800);
    } catch {
      setError("Nie udało się skopiować szkicu. Zaznacz go i skopiuj ręcznie.");
    }
  }

  return <section className="card triage-page">
    <header className="login-header"><div><p className="muted">Studio Nova · asystent obsługi</p><h1>Triage maili</h1></div><nav className="header-actions" aria-label="Nawigacja"><Link href="/" className="header-link">Czat</Link><Link href="/email-triage" className="header-link" aria-current="page">Triage</Link></nav></header>
    <p className="muted">Wklej maksymalnie 10 maili. Oddziel je osobną linią zawierającą tylko trzy myślniki: <code>---</code></p>
    <form onSubmit={sortEmails} className="triage-form">
      <label htmlFor="triage-emails">Maile do posortowania</label>
      <textarea id="triage-emails" value={text} onChange={(event) => setText(event.target.value)} placeholder="Od: klient@example.com&#10;Temat: Pytanie o zamówienie&#10;&#10;Treść wiadomości…&#10;---&#10;Od: kolejna osoba…" required disabled={busy} />
      <button type="submit" disabled={busy || !text.trim()}>{busy ? "Agent sortuje…" : "Posortuj"}</button>
    </form>
    {busy && <p className="muted" role="status">Agent sortuje…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {cards.length > 0 && <>
    <p className="triage-summary" aria-label="Podsumowanie priorytetów">Priorytety: <strong>Wysoki {cards.filter((card) => card.result?.priority === "wysoki").length}</strong> · <strong>Średni {cards.filter((card) => card.result?.priority === "średni").length}</strong> · <strong>Niski {cards.filter((card) => card.result?.priority === "niski").length}</strong></p>
    <section className="triage-results" aria-label="Wyniki sortowania">{cards.map((card, index) => <article className="triage-result" key={index}>
      {card.error ? <p className="error" role="alert">Nie udało się przetworzyć tego maila. Spróbuj ponownie.</p> : card.result && <>
        <h2>{card.result.sender} — {card.result.subject}</h2>
        <dl><dt>Kategoria</dt><dd>{card.result.category}</dd><dt>Priorytet</dt><dd>{card.result.priority}</dd><dt>Uzasadnienie</dt><dd>{card.result.reasoning}</dd><dt>Szkic odpowiedzi</dt><dd className="triage-draft">{card.result.draft}{card.result.sourceTitle && <span className="triage-source">Źródło: {card.result.sourceTitle}</span>}</dd></dl>
        <button type="button" className="ghost" onClick={() => copyDraft(card.result!.draft, index)}>{copied === index ? "Skopiowano" : "Kopiuj szkic"}</button>
      </>}
    </article>)}</section></>}
  </section>;
}
