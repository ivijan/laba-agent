"use client";

import { useState } from "react";
import Link from "next/link";
import { MISSIONS } from "@/lib/missions";

type MissionResult = { report: string; sources: Array<{ title: string; url: string }> };

export default function Missions() {
  const [selectedId, setSelectedId] = useState(MISSIONS[0]?.id ?? "");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MissionResult | null>(null);
  const mission = MISSIONS.find((item) => item.id === selectedId);

  async function runMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mission || !fieldValues.topic?.trim()) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/misje", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ missionId: mission.id, input: Object.fromEntries(mission.fields.map((field) => [field.name, fieldValues[field.name]?.trim() ?? ""])) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się wykonać misji. Spróbuj ponownie.");
      setResult(data as MissionResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Nie udało się połączyć z agentem. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="card triage-page missions-page">
    <header className="login-header"><div><p className="muted">Studio Nova · asystent obsługi</p><h1>Misje</h1></div><nav className="header-actions" aria-label="Nawigacja"><Link href="/" className="header-link">Czat</Link><Link href="/misje" className="header-link" aria-current="page">Misje</Link></nav></header>
    <p className="muted">Wybierz zadanie, podaj dane i odbierz wynik do przeczytania.</p>
    <div className="mission-list" aria-label="Lista misji">
      {MISSIONS.map((item) => <button key={item.id} type="button" className={`mission-option${selectedId === item.id ? " selected" : ""}`} onClick={() => { setSelectedId(item.id); setResult(null); setError(""); }} aria-pressed={selectedId === item.id}>
        <strong>{item.name}</strong><span>{item.description}</span>
      </button>)}
    </div>
    {mission && <form onSubmit={runMission} className="triage-form">
      {mission.fields.map((field) => <label key={field.name} htmlFor={`mission-${field.name}`}>{field.label}
        <input id={`mission-${field.name}`} value={fieldValues[field.name] ?? ""} onChange={(event) => setFieldValues((current) => ({ ...current, [field.name]: event.target.value }))} placeholder={field.description} maxLength={field.maxLength} required disabled={busy} />
      </label>)}
      <button type="submit" disabled={busy || mission.fields.some((field) => !fieldValues[field.name]?.trim())}>{busy ? "Agent pracuje…" : "Uruchom misję"}</button>
    </form>}
    {busy && <p className="muted" role="status">Agent pracuje…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {result && <article className="mission-result">
      <h2>Raport</h2><div className="mission-report">{result.report}</div>
      <h3>Źródła</h3>
      {result.sources.length ? <ul>{result.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ul> : <p>Wyszukiwanie nie zwróciło żadnych źródeł. Nie udało się potwierdzić informacji dla tego tematu.</p>}
    </article>}
  </section>;
}
