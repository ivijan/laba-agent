import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { BOT_NAME } from "@/lib/persona";
import ProfileEditor from "./profile-editor";

async function ProfileContent() {
  if (!(await getAuthenticatedUser())) redirect("/login");
  return <main className="app"><ProfileEditor botName={BOT_NAME} /></main>;
}
export default function ProfilePage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><ProfileContent /></Suspense>;
}
