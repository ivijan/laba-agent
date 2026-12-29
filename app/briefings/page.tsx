import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedUser } from "@/lib/auth";
import { pobierzHistorieBriefingow } from "@/lib/briefing";
import { LinkifiedText } from "@/app/components/LinkifiedText";

async function BriefingsContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const briefings = await pobierzHistorieBriefingow();
  return (
    <main className="app" data-auth-user-id={user.id}>
      <section className="card history-page">
        <header className="chat-header">
          <div className="brand"><span className="brand-mark" aria-hidden="true">DG</span><div className="brand-copy"><h1>Briefingi</h1><p className="chat-intro">Historia porannych podsumowań</p></div></div>
          <div className="header-actions"><Link href="/" className="header-link">Czat</Link></div>
        </header>
        <div className="briefings-list">
          {briefings.length === 0 && <p className="history-empty">Nie ma jeszcze zapisanych briefingów. Gdy pojawi się pierwszy, znajdziesz go tutaj.</p>}
          {briefings.map((briefing) => (
            <details className="briefing-entry" key={briefing.id}>
              <summary className="briefing-entry-summary">
                <time dateTime={briefing.created_at}>{new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw", timeZoneName: "short" }).format(new Date(briefing.created_at))} (Europe/Warsaw)</time>
                <span className="card-status">{briefing.trigger_type}</span>
                <span className={`card-status${briefing.status === "ok" ? "" : " is-missing"}`}>{briefing.status}</span>
              </summary>
              <div className="briefing-entry-content"><p><LinkifiedText text={briefing.content} /></p></div>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function BriefingsPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie briefingów…</p></main>}><BriefingsContent /></Suspense>;
}
