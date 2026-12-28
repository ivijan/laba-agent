import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import UploadForm from "./upload-form";

async function UploadContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!isAdministrator(user.email)) {
    return <main className="app" data-auth-user-id={user.id}><section className="card upload-page"><h1>Brak dostępu</h1></section></main>;
  }
  return <main className="app" data-auth-user-id={user.id}><UploadForm /></main>;
}
export default function UploadPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><UploadContent /></Suspense>;
}
