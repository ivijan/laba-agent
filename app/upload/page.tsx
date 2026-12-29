import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { recordSecurityEvent } from "@/lib/security-events";
import UploadForm from "./upload-form";

async function UploadContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) {
    await recordSecurityEvent(null, "brak dostępu", "Nieuprawniona próba otwarcia panelu bazy wiedzy.");
    redirect("/login");
  }
  if (!isAdministrator(user.email)) {
    await recordSecurityEvent(user, "brak dostępu", "Nieuprawniona próba otwarcia panelu bazy wiedzy.");
    return <main className="app" data-auth-user-id={user.id}><section className="card upload-page"><h1>Brak dostępu</h1><p className="muted">Baza wiedzy jest dostępna tylko dla administratorów.</p><Link className="header-link" href="/">Wróć do czatu</Link></section></main>;
  }
  return <main className="app" data-auth-user-id={user.id}><UploadForm /></main>;
}
export default function UploadPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><UploadContent /></Suspense>;
}
