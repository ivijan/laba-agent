"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MISSIONS } from "@/lib/missions";

type MissionSource = { title: string; url: string };
type MeetingResult = {
  agreements: string[];
  tasks: Array<{ owner: string; task: string; dueDate: string }>;
  openQuestions: string[];
  clarification?: string;
  generatedAt: string;
};
type MissionResult =
  | { summary: string; facts: Array<{ text: string; sourceNumbers: number[] }>; unknowns: string[]; conclusions: string[]; sources: MissionSource[]; generatedAt: string }
  | { companies: [string, string, string] | string[]; rows: Array<{ criterion: string; values: [string, string, string] }>; recommendation: string; sources: MissionSource[]; generatedAt: string }
  | MeetingResult;
type MissionRun = {
  mission: string;
  input: Record<string, unknown> | string;
  result: MissionResult | string;
  created_at: string;
};

function readStoredInput(value: MissionRun["input"]) {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return { notes: value };
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  return Object.fromEntries(Object.entries(parsed).map(([key, item]) => [key, typeof item === "string" ? item : String(item ?? "")]));
}

function readStoredResult(value: MissionRun["result"]): MissionResult | null {
  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  if ("rows" in parsed || "agreements" in parsed || "summary" in parsed) return parsed as MissionResult;
  return null;
}

function formatCompletionTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Czas wykonania niedostępny";
  return new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Warsaw",
  }).format(date);
}

function resultAsText(result: MissionResult) {
  const completed = `Wykonano: ${formatCompletionTime(result.generatedAt)}`;
  if ("rows" in result) {
    const table = [
      ["Kryterium", ...result.companies].join(" | "),
      ["---", ...result.companies.map(() => "---")].join(" | "),
      ...result.rows.map((row) => [row.criterion, ...row.values].join(" | ")),
    ].join("\n");
    const sources = result.sources.length
      ? result.sources.map((source, index) => `[${index + 1}] ${source.title || source.url} — ${source.url}`).join("\n")
      : "Wyszukiwanie nie zwróciło źródeł.";
    return `Porównanie\n\n${table}\n\nRekomendacja\n${result.recommendation}\n\nŹródła\n${sources}\n\n${completed}`;
  }
  if ("agreements" in result) {
    const agreements = result.agreements.length ? result.agreements.map((item) => `- ${item}`).join("\n") : "Brak ustaleń.";
    const tasks = result.tasks.length
      ? result.tasks.map((item) => `- Kto: ${item.owner}; Co: ${item.task}; Do kiedy: ${item.dueDate}`).join("\n")
      : "Brak zadań.";
    const questions = result.openQuestions.length ? result.openQuestions.map((item) => `- ${item}`).join("\n") : "Brak pytań otwartych.";
    return `${result.clarification ? `${result.clarification}\n\n` : ""}Ustalenia\n${agreements}\n\nZadania\n${tasks}\n\nPytania otwarte\n${questions}\n\n${completed}`;
  }
  const facts = result.facts.length
    ? result.facts.map((fact) => `- ${fact.text} ${fact.sourceNumbers.map((number) => `[${number}]`).join("")}`).join("\n")
    : "Brak potwierdzonych faktów.";
  const unknowns = result.unknowns.length ? result.unknowns.map((item) => `- ${item}`).join("\n") : "Nie wskazano dodatkowych niewiadomych.";
  const conclusions = result.conclusions.length ? result.conclusions.map((item) => `- ${item}`).join("\n") : "Brak wniosków opartych na źródłach.";
  const sources = result.sources.length
    ? result.sources.map((source, index) => `[${index + 1}] ${source.title || source.url} — ${source.url}`).join("\n")
    : "Wyszukiwanie nie zwróciło źródeł.";
  return `Raport\n\nPodsumowanie\n${result.summary}\n\nFakty\n${facts}\n\nCzego nie udało się ustalić\n${unknowns}\n\nWnioski\n${conclusions}\n\nŹródła\n${sources}\n\n${completed}`;
}

export default function Missions() {
  const [selectedId, setSelectedId] = useState(MISSIONS[0]?.id ?? "");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [result, setResult] = useState<MissionResult | null>(null);
  const [runs, setRuns] = useState<MissionRun[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runsError, setRunsError] = useState("");
  const mission = MISSIONS.find((item) => item.id === selectedId);
  const criteriaValue = fieldValues.criteria ?? "";
  const criteria = criteriaValue.split(",").map((value) => value.trim()).filter(Boolean);
  const criteriaReady = mission?.workflow !== "comparison" || (
    criteria.length >= 2 && criteria.length <= 5 && new Set(criteria.map((value) => value.toLocaleLowerCase("pl-PL"))).size === criteria.length
  );
  const formReady = !!mission && mission.fields.every((field) => {
    const value = fieldValues[field.name]?.trim() ?? "";
    if (!value) return false;
    if (field.minLines || field.maxLines) {
      const lineCount = value.split(/\r?\n/).filter((line) => line.trim()).length;
      if (field.minLines && lineCount < field.minLines) return false;
      if (field.maxLines && lineCount > field.maxLines) return false;
    }
    return true;
  });

  useEffect(() => {
    let active = true;
    setRuns([]);
    setRunsError("");
    if (!mission) return () => { active = false; };
    setRunsLoading(true);
    fetch(`/api/misje?mission=${encodeURIComponent(mission.id)}`)
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error ?? "Nie udało się wczytać wykonań.");
        if (active) setRuns(data.runs as MissionRun[]);
      })
      .catch((cause) => {
        if (active) setRunsError(cause instanceof Error ? cause.message : "Nie udało się wczytać wykonań.");
      })
      .finally(() => { if (active) setRunsLoading(false); });
    return () => { active = false; };
  }, [mission?.id]);

  async function runMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mission || (mission.workflow !== "meeting" && (!formReady || !criteriaReady))) return;
    setBusy(true);
    setError("");
    setCopyMessage("");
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
      const historyResponse = await fetch(`/api/misje?mission=${encodeURIComponent(mission.id)}`);
      const historyData = await historyResponse.json().catch(() => null);
      if (historyResponse.ok) setRuns(historyData.runs as MissionRun[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Nie udało się połączyć z agentem. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  async function copyResult() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(resultAsText(result));
      setCopyMessage("Skopiowano wynik.");
    } catch {
      setCopyMessage("Nie udało się skopiować. Zaznacz tekst wyniku i skopiuj go ręcznie.");
    }
  }

  return <section className="card triage-page missions-page">
    <header className="login-header"><div><p className="muted">Studio Nova · asystent obsługi</p><h1>Misje</h1></div><nav className="header-actions" aria-label="Nawigacja"><Link href="/" className="header-link">Czat</Link><Link href="/misje" className="header-link" aria-current="page">Misje</Link></nav></header>
    <p className="muted">Wybierz zadanie, podaj dane i odbierz wynik do przeczytania.</p>
    <div className="mission-list" aria-label="Lista misji">
      {MISSIONS.map((item) => <article key={item.id} className="mission-entry">
        <button type="button" className={`mission-option${selectedId === item.id ? " selected" : ""}`} onClick={() => { setSelectedId(item.id); setResult(null); setError(""); setCopyMessage(""); }} aria-pressed={selectedId === item.id}>
          <strong>{item.name}</strong><span>{item.description}</span>
        </button>
        <details className="mission-details">
          <summary>Opis misji</summary>
          <dl><dt>Cel</dt><dd>{item.goal}</dd><dt>Dostępne narzędzia</dt><dd>{item.availableTools}</dd><dt>Format wyniku</dt><dd>{item.outputFormat}</dd><dt>Sprawdź przed użyciem</dt><dd>{item.humanReview}</dd></dl>
        </details>
      </article>)}
    </div>
    {mission && <form onSubmit={runMission} className="triage-form">
      {mission.fields.map((field) => <label key={field.name} htmlFor={`mission-${field.name}`}>{field.label}
        {field.type === "textarea"
          ? <textarea id={`mission-${field.name}`} value={fieldValues[field.name] ?? ""} onChange={(event) => setFieldValues((current) => ({ ...current, [field.name]: event.target.value }))} placeholder={field.description} maxLength={field.maxLength} required={mission.workflow !== "meeting"} disabled={busy} />
          : <input id={`mission-${field.name}`} value={fieldValues[field.name] ?? ""} onChange={(event) => setFieldValues((current) => ({ ...current, [field.name]: event.target.value }))} placeholder={field.description} maxLength={field.maxLength} required disabled={busy} />}
      </label>)}
      {mission.workflow === "comparison" && <p className="muted mission-help">Podaj od 2 do 5 różnych kryteriów, oddzielając je przecinkami.</p>}
      {mission.workflow === "meeting" && <p className="muted mission-help">Wklej od 3 do 100 niepustych linii. Brakująca osoba lub termin zostaną wyraźnie oznaczone.</p>}
      <button type="submit" disabled={busy || (mission.workflow !== "meeting" && (!formReady || !criteriaReady))}>{busy ? "Agent pracuje…" : "Uruchom misję"}</button>
    </form>}
    {mission && <section className="mission-runs" aria-label={`Ostatnie wykonania misji ${mission.name}`}>
      <h2>Ostatnie wykonania</h2>
      {runsLoading && <p className="muted">Wczytuję historię…</p>}
      {runsError && <p className="error" role="alert">{runsError}</p>}
      {!runsLoading && !runsError && runs.length === 0 && <p className="muted">Brak zapisanych wykonań tej misji.</p>}
      {runs.length > 0 && <ul>{runs.map((run, index) => {
        const runInput = readStoredInput(run.input);
        const preview = Object.values(runInput).map((value) => value.replace(/\s+/g, " ").trim()).filter(Boolean).join(" · ");
        return <li key={`${run.created_at}-${index}`}>
          <button type="button" className="mission-run-button" onClick={() => {
            const savedResult = readStoredResult(run.result);
            if (!savedResult) {
              setRunsError("Nie udało się odczytać zapisanego wyniku.");
              return;
            }
            setResult(savedResult);
            setFieldValues(runInput);
            setError("");
            setCopyMessage("");
            window.setTimeout(() => document.getElementById("mission-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
          }}>
            <strong>{formatCompletionTime(run.created_at)}</strong>
            {preview && <span>{preview.slice(0, 180)}{preview.length > 180 ? "…" : ""}</span>}
          </button>
        </li>;
      })}</ul>}
    </section>}
    {busy && <p className="muted" role="status">Agent pracuje…</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {result && <article id="mission-result" className="mission-result">
      {"rows" in result ? <>
        <h2>Porównanie</h2>
        <div className="mission-table-wrap"><table className="mission-table">
          <thead><tr><th scope="col">Kryterium</th>{result.companies.map((company, index) => <th scope="col" key={`${company}-${index}`}>{company}</th>)}</tr></thead>
          <tbody>{result.rows.map((row) => <tr key={row.criterion}><th scope="row">{row.criterion}</th>{row.values.map((value, index) => <td key={`${row.criterion}-${index}`}>{value}</td>)}</tr>)}</tbody>
        </table></div>
        <h3>Rekomendacja</h3><p>{result.recommendation}</p>
        <h3>Źródła</h3>
        {result.sources.length ? <ol>{result.sources.map((source, index) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ol> : <p>Wyszukiwanie nie zwróciło żadnych źródeł.</p>}
      </> : "agreements" in result ? <>
        <h2>Notatka ze spotkania</h2>
        {result.clarification && <p className="mission-clarification" role="status">{result.clarification}</p>}
        <h3>Ustalenia</h3>
        {result.agreements.length ? <ul>{result.agreements.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>Brak ustaleń.</p>}
        <h3>Zadania</h3>
        {result.tasks.length ? <ul>{result.tasks.map((item, index) => <li key={`${index}-${item.task}`}><strong>Kto:</strong> {item.owner}; <strong>Co:</strong> {item.task}; <strong>Do kiedy:</strong> {item.dueDate}</li>)}</ul> : <p>Brak zadań.</p>}
        <h3>Pytania otwarte</h3>
        {result.openQuestions.length ? <ul>{result.openQuestions.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>Brak pytań otwartych.</p>}
      </> : <>
        <h2>Raport</h2>
        <h3>Podsumowanie</h3><p>{result.summary}</p>
        <h3>Fakty</h3>
        {result.facts.length ? <ul>{result.facts.map((fact, index) => <li key={`${index}-${fact.text}`}>{fact.text} {fact.sourceNumbers.map((number) => <strong key={number}>[{number}]</strong>)}</li>)}</ul> : <p>Brak potwierdzonych faktów.</p>}
        <h3>Czego nie udało się ustalić</h3>
        {result.unknowns.length ? <ul>{result.unknowns.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>Nie wskazano dodatkowych niewiadomych.</p>}
        <h3>Wnioski</h3>
        {result.conclusions.length ? <ul>{result.conclusions.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul> : <p>Brak wniosków opartych na źródłach.</p>}
        <h3>Źródła</h3>
        {result.sources.length ? <ol>{result.sources.map((source, index) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title || source.url}</a></li>)}</ol> : <p>Wyszukiwanie nie zwróciło żadnych źródeł.</p>}
      </>}
      <p className="mission-completed-at">Wykonano: {formatCompletionTime(result.generatedAt)}</p>
      <button type="button" className="ghost" onClick={copyResult}>Kopiuj jako tekst</button>
      {copyMessage && <p className="muted" role="status">{copyMessage}</p>}
    </article>}
  </section>;
}
