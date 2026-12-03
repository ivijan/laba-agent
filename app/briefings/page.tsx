import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedUser } from "@/lib/auth";
import { pobierzHistorieBriefingow } from "@/lib/briefing";

async function BriefingsContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const briefings = await pobierzHistorieBriefingow();
  return (
    <main className="app" data-auth-user-id={user.id}>
      <section className="card history-page">
        <header className="chat-header">
          <div className="brand"><span className="brand-mark" aria-hidden="true">SN</span><div className="brand-copy"><h1>Briefingi</h1><p className="chat-intro">Historia raportów i reakcji dla zespołu</p></div></div>
          <div className="header-actions"><Link href="/" className="header-link">Czat</Link></div>
        </header>
        <div className="briefings-list">
          {briefings.length === 0 && <p className="history-empty">Nie ma jeszcze zapisanych briefingów.</p>}
          {briefings.map((briefing) => (
            <article className="travel-summary" key={briefing.id}>
              <div className="travel-card-heading">
                <h2>{new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Warsaw", timeZoneName: "short" }).format(new Date(briefing.created_at))} (Europe/Warsaw)</h2>
                <span className={`card-status${briefing.status === "ok" ? "" : " is-missing"}`}>{briefing.status}</span>
              </div>
              <p style={{ whiteSpace: "pre-line" }}>{briefing.content}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function BriefingsPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie briefingów…</p></main>}><BriefingsContent /></Suspense>;
}
