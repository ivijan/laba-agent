"use client";

import { useState } from "react";
import Link from "next/link";
import { MISSIONS } from "@/lib/missions";

type MissionSource = { title: string; url: string };
type MissionResult =
  | { report: string; sources: MissionSource[] }
  | { companies: [string, string, string] | string[]; criteria: string[]; rows: Array<{ criterion: string; values: [string, string, string] }>; recommendation: string; sources: MissionSource[] };

export default function Missions() {
  const [selectedId, setSelectedId] = useState(MISSIONS[0]?.id ?? "");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<MissionResult | null>(null);
  const mission = MISSIONS.find((item) => item.id === selectedId);
  const criteriaValue = fieldValues.criteria ?? "";
  const criteria = criteriaValue.split(",").map((value) => value.trim()).filter(Boolean);
  const criteriaReady = mission?.workflow !== "comparison" || (
    criteria.length >= 2 && criteria.length <= 5 && new Set(criteria.map((value) => value.toLocaleLowerCase("pl-PL"))).size === criteria.length
  );

  async function runMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mission || mission.fields.some((field) => !fieldValues[field.name]?.trim()) || !criteriaReady) return;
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
      {mission.workflow === "comparison" && <p className="muted mission-help">Podaj od 2 do 5 różnych kryteriów, oddzielając je przecinkami.</p>}
      <button type="submit" disabled={busy || mission.fields.some((field) => !fieldValues[field.name]?.trim()) || !criteriaReady}>{busy ? "Agent pracuje…" : "Uruchom misję"}</button>
    </form>}
    {busy && <p className="muted" role="status">Agent pracuje…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {result && <article className="mission-result">
      {"rows" in result ? <>
        <h2>Porównanie</h2>
        <div className="mission-table-wrap"><table className="mission-table">
          <thead><tr><th scope="col">Kryterium</th>{result.companies.map((company, index) => <th scope="col" key={`${company}-${index}`}>{company}</th>)}</tr></thead>
          <tbody>{result.rows.map((row) => <tr key={row.criterion}><th scope="row">{row.criterion}</th>{row.values.map((value, index) => <td key={`${row.criterion}-${index}`}>{value}</td>)}</tr>)}</tbody>
        </table></div>
        <h3>Rekomendacja</h3><p>{result.recommendation}</p>
      </> : <><h2>Raport</h2><div className="mission-report">{result.report}</div></>}
      <h3>Źródła</h3>
      {result.sources.length ? <ul>{result.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ul> : <p>Wyszukiwanie nie zwróciło żadnych źródeł. Nie udało się potwierdzić informacji dla tego tematu.</p>}
    </article>}
  </section>;
}
