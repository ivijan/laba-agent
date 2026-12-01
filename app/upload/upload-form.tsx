"use client";

import { useState } from "react";
import Link from "next/link";

const MAX_CONTENT_LENGTH = 20_000;

export default function UploadForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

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
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Nie udało się zapisać dokumentu.");

      setNotice(`Zapisano dokument „${data.title}”: ${data.chunks} fragmentów`);
      setTitle("");
      setContent("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Nie udało się zapisać dokumentu.");
    } finally {
      setSaving(false);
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
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="np. Cennik gier" />
        </label>
        <label>
          Treść
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value.slice(0, MAX_CONTENT_LENGTH))}
            maxLength={MAX_CONTENT_LENGTH}
            rows={14}
            placeholder="Wklej treść dokumentu. Oddziel akapity pustą linią."
          />
          <span className="small upload-counter">{content.length.toLocaleString("pl-PL")} / 20 000 znaków</span>
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Zapisuję…" : "Dodaj do bazy wiedzy"}
        </button>
      </form>

      {error && <p className="error upload-message" role="alert">{error}</p>}
      {notice && <p className="upload-notice" role="status">{notice}</p>}
    </section>
  );
}
