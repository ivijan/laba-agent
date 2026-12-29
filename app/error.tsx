"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <main className="app page-state-shell"><section className="card page-state" role="alert">
    <span className="page-state-mark is-error" aria-hidden="true">!</span>
    <p className="page-state-kicker">DORADCA SKLEPU Z GRAMI</p>
    <h1>Nie udało się wczytać strony</h1>
    <p>Odśwież widok. Jeśli problem wróci, spróbuj ponownie za chwilę.</p>
    <div className="page-state-actions"><button type="button" onClick={retry}>Spróbuj ponownie</button><Link className="header-link" href="/">Wróć do czatu</Link></div>
  </section></main>;
}
