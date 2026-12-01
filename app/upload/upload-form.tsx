"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const MAX_CONTENT_LENGTH = 20_000;
type SplittingMode = "paragraphs" | "fixed";

type KnowledgeDocument = {
  id: string | number;
  title: string;
  created_at: string;
  chunks: number;
};

type ImportEvent =
  | { type: "stage"; message: string }
  | { type: "complete"; title: string; chunks: number }
  | { type: "error"; stage: string; message: string; suggestion: string };

export default function UploadForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [splittingMode, setSplittingMode] = useState<SplittingMode>("paragraphs");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [phase, setPhase] = useState("");
  const [saving, setSaving] = useState(false);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [removingId, setRemovingId] = useState<string | number | null>(null);

  async function loadDocuments() {
    setListLoading(true);
    setListError("");
    try {
      const response = await fetch("/api/upload");
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się wczytać dokumentów.");
      setDocuments(data.documents ?? []);
    } catch (loadError) {
      setListError(loadError instanceof Error ? loadError.message : "Nie udało się wczytać dokumentów.");
    } finally {
      setListLoading(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
  }, []);

  async function sendImport(replaceExisting: boolean) {
    setPhase("Sprawdzam tytuł…");
    const response = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, replaceExisting, splittingMode }),
    });

    if (response.status === 409) {
      const data = await response.json().catch(() => null);
      if (data?.requiresConfirmation) {
        const approved = window.confirm(`Dokument „${title.trim()}” już istnieje. Czy zastąpić poprzednią wersję?`);
        if (approved) return sendImport(true);
        setPhase("");
        return;
      }
    }

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setPhase("");
      setError(`Etap: sprawdzanie dokumentu. ${data?.error ?? "Nie udało się rozpocząć importu."} Sprawdź połączenie z bazą i spróbuj ponownie.`);
      return;
    }

    if (!response.body) {
      setPhase("");
      setError("Etap: import. Serwer nie zwrócił postępu. Odśwież stronę i spróbuj ponownie.");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let completed = false;
    let failed = false;

    const handleEvent = async (event: ImportEvent) => {
      if (event.type === "stage") {
        setPhase(event.message);
      } else if (event.type === "error") {
        failed = true;
        setPhase("");
        setError(`Etap: ${event.stage} ${event.message} ${event.suggestion}`);
      } else {
        completed = true;
        setPhase("");
        setNotice(`Zapisano dokument „${event.title}”: ${event.chunks} fragmentów`);
        setTitle("");
        setContent("");
        await loadDocuments();
      }
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          await handleEvent(JSON.parse(line) as ImportEvent);
        }
        if (done) break;
      }
      if (buffer.trim()) await handleEvent(JSON.parse(buffer) as ImportEvent);
      if (!completed && !failed) {
        setPhase("");
        setError("Etap: import. Serwer zakończył pracę bez potwierdzenia zapisu. Sprawdź listę dokumentów i spróbuj ponownie.");
      }
    } catch {
      setPhase("");
      setError("Etap: odbieranie wyniku. Nie udało się potwierdzić zapisu. Odśwież listę dokumentów przed ponowieniem importu.");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!title.trim()) {
      setError("Wpisz tytuł dokumentu.");
      return;
    }
    if (!content.trim()) {
      setError("Wpisz treść dokumentu.");
      return;
    }

    setSaving(true);
    try {
      await sendImport(false);
    } catch {
      setPhase("");
      setError("Etap: wysyłanie dokumentu. Sprawdź połączenie z internetem i spróbuj ponownie.");
    } finally {
      setSaving(false);
    }
  }

  async function removeDocument(document: KnowledgeDocument) {
    if (!window.confirm(`Czy na pewno usunąć dokument „${document.title}” i wszystkie jego fragmenty?`)) return;
    setRemovingId(document.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: document.id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się usunąć dokumentu.");
      setNotice(`Usunięto dokument „${document.title}”.`);
      await loadDocuments();
    } catch (removeError) {
      setError(`Etap: usuwanie dokumentu. ${removeError instanceof Error ? removeError.message : "Nie udało się usunąć dokumentu."} Sprawdź połączenie z bazą i spróbuj ponownie.`);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="card upload-page">
      <header className="upload-header">
        <div>
          <p className="upload-kicker">BAZA WIEDZY</p>
          <h1>Dodaj dokument</h1>
          <p className="muted">Akapity zostaną zapisane jako osobne fragmenty. Długie akapity podzielimy na granicy zdań.</p>
        </div>
        <Link href="/" className="header-link">Wróć do czatu</Link>
      </header>

      <form className="upload-form" onSubmit={submit}>
        <label>
          Tytuł
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="np. Cennik gier" disabled={saving} />
        </label>
        <label>
          Treść
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value.slice(0, MAX_CONTENT_LENGTH))}
            maxLength={MAX_CONTENT_LENGTH}
            rows={14}
            placeholder="Wklej treść dokumentu. Oddziel akapity pustą linią."
            disabled={saving}
          />
          <span className="small upload-counter">{content.length.toLocaleString("pl-PL")} / 20 000 znaków</span>
        </label>
        <label>
          Sposób dzielenia tekstu
          <select
            value={splittingMode}
            onChange={(event) => setSplittingMode(event.target.value as SplittingMode)}
            disabled={saving}
          >
            <option value="paragraphs">Akapity</option>
            <option value="fixed">Stałe kawałki — 300 znaków, zakładka 50</option>
          </select>
        </label>
        <button type="submit" disabled={saving}>
          {saving ? phase || "Importuję…" : "Dodaj do bazy wiedzy"}
        </button>
      </form>

      {phase && <p className="upload-progress" role="status" aria-live="polite">{phase}</p>}
      {error && <p className="error upload-message" role="alert">{error}</p>}
      {notice && <p className="upload-notice" role="status">{notice}</p>}

      <section className="upload-documents" aria-labelledby="documents-heading">
        <div className="upload-documents-heading">
          <div>
            <p className="upload-kicker">ZAPISANE ŹRÓDŁA</p>
            <h2 id="documents-heading">Dokumenty w bazie</h2>
          </div>
          <button type="button" className="ghost" onClick={() => void loadDocuments()} disabled={listLoading || saving}>
            Odśwież
          </button>
        </div>

        {listLoading ? <p className="muted">Wczytuję dokumenty…</p> : null}
        {listError && <p className="error" role="alert">{listError}</p>}
        {!listLoading && !listError && documents.length === 0 && <p className="muted">Baza wiedzy jest jeszcze pusta.</p>}
        {documents.length > 0 && (
          <ul className="upload-document-list">
            {documents.map((document) => (
              <li key={document.id} className="upload-document-item">
                <div className="upload-document-details">
                  <strong>{document.title}</strong>
                  <span className="small">Wersja: {new Date(document.created_at).toLocaleString("pl-PL")}</span>
                  <span className="small">{document.chunks} fragmentów</span>
                </div>
                <button
                  type="button"
                  className="ghost upload-delete"
                  onClick={() => void removeDocument(document)}
                  disabled={saving || removingId !== null}
                >
                  {removingId === document.id ? "Usuwam…" : "Usuń"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
