import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { BOT_INTRO, BOT_NAME, IMAGE_SUGGESTIONS } from "@/lib/persona";
import Chat from "./components/Chat";

async function HomeContent({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  await connection();
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  const displayName = typeof user.user_metadata.full_name === "string" && user.user_metadata.full_name.trim()
    ? user.user_metadata.full_name.trim()
    : user.email ?? "";
  const candidateAvatar = user.user_metadata.avatar_url;
  let avatarUrl: string | undefined;
  if (typeof candidateAvatar === "string") {
    try {
      const parsed = new URL(candidateAvatar);
      if (parsed.protocol === "https:") avatarUrl = parsed.toString();
    } catch {
      // Nie renderujemy niezaufanej albo nieprawidłowej wartości jako obrazka.
    }
  }
  return (
    <main className="app" data-auth-user-id={user.id}>
      <Chat
        key={user.id}
        botName={BOT_NAME}
        intro={BOT_INTRO}
        imageSuggestions={IMAGE_SUGGESTIONS}
        requestedConversationId={typeof params.id === "string" ? params.id : undefined}
        isAdministrator={isAdministrator(user.email)}
        userEmail={user.email ?? ""}
        userName={displayName}
        userAvatarUrl={avatarUrl}
      />
    </main>
  );
}
export default function Home({ searchParams }: { searchParams: Promise<{ id?: string | string[] }> }) {
  return <Suspense fallback={<main className="app"><p className="muted">Ładowanie…</p></main>}><HomeContent searchParams={searchParams} /></Suspense>;
}
