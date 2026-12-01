import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { BOT_INTRO, BOT_NAME, IMAGE_SUGGESTIONS } from "@/lib/persona";
import Chat from "./components/Chat";

async function HomeContent({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  return (
    <main className="app" data-auth-user-id={user.id}>
      <Chat
        key={user.id}
        botName={BOT_NAME}
        intro={BOT_INTRO}
        imageSuggestions={IMAGE_SUGGESTIONS}
        requestedConversationId={typeof params.id === "string" ? params.id : undefined}
        userEmail={user.email ?? ""}
      />
    </main>
  );
}
export default function Home({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><HomeContent searchParams={searchParams} /></Suspense>;
}
