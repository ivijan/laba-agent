import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { BOT_NAME, HISTORY_EMPTY_MESSAGE } from "@/lib/persona";
import HistoryList from "./history-list";

async function HistoryContent() {
  if (!(await getAuthenticatedUser())) redirect("/login");
  return <main className="app"><HistoryList botName={BOT_NAME} emptyMessage={HISTORY_EMPTY_MESSAGE} /></main>;
}
export default function HistoryPage() {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><HistoryContent /></Suspense>;
}
