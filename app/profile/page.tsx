import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { BOT_NAME } from "@/lib/persona";
import ProfileEditor from "./profile-editor";

async function ProfileContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <main className="app" data-auth-user-id={user.id}><ProfileEditor botName={BOT_NAME} /></main>;
}
export default function ProfilePage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><ProfileContent /></Suspense>;
}
