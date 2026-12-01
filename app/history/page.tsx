import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { BOT_NAME, HISTORY_EMPTY_MESSAGE } from "@/lib/persona";
import HistoryList from "./history-list";

async function HistoryContent() {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  return <main className="app" data-auth-user-id={user.id}><HistoryList botName={BOT_NAME} emptyMessage={HISTORY_EMPTY_MESSAGE} /></main>;
}
export default function HistoryPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><HistoryContent /></Suspense>;
}
