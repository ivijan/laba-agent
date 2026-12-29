import { getAuthenticatedContext } from "@/lib/auth";

export async function GET(request: Request) {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }

  try {
    const { supabase } = context;
    const conversationId = new URL(request.url).searchParams.get("id");
    if (!conversationId) {
      const { data: conversations, error } = await supabase
        .from("conversations")
        .select("id, title, created_at")
        .eq("user_id", context.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = conversations ?? [];
      const counts = new Map<string, number>();
      if (rows.length) {
        const { data: messages, error: countError } = await supabase
          .from("messages")
          .select("conversation_id")
          .in("conversation_id", rows.map((row) => row.id));
        if (countError) throw countError;
        for (const message of messages ?? []) {
          const key = String(message.conversation_id);
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
      return Response.json({ conversations: rows.map((row) => ({
        ...row,
        messageCount: counts.get(String(row.id)) ?? 0,
      })) });
    }

    const { data: conversation, error } = await supabase
      .from("conversations")
      .select("id, title")
      .eq("id", conversationId)
      .eq("user_id", context.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!conversation) return Response.json({ error: "Nie znaleziono." }, { status: 404 });

    const { data: rows, error: messagesError } = await supabase
      .from("messages")
      .select("id, role, content")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });

    if (messagesError) throw messagesError;

    return Response.json({
      conversation,
      messages: (rows ?? []).map((row) => ({
        id: String(row.id),
        role: row.role,
        parts: [{ type: "text", text: row.content }],
      })),
    });
  } catch (error) {
    console.error("Nie udało się wczytać rozmowy:", error);
    return Response.json({ error: "Nie udało się wczytać rozmowy z bazy." }, { status: 500 });
  }
}

export async function POST() {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }

  try {
    const { supabase } = context;
    const { data, error } = await supabase
      .from("conversations")
      .insert({ title: "Nowa rozmowa", user_id: context.user.id })
      .select("id, title")
      .single();

    if (error) throw error;
    return Response.json({ conversation: data });
  } catch (error) {
    console.error("Nie udało się utworzyć rozmowy:", error);
    return Response.json({ error: "Nie udało się utworzyć rozmowy w bazie." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    return Response.json({ error: "Brak prawidłowej rozmowy." }, { status: 400 });
  }

  try {
    const { supabase } = context;
    const { data: ownedConversation, error: ownershipError } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", id)
      .eq("user_id", context.user.id)
      .maybeSingle();
    if (ownershipError) throw ownershipError;
    if (!ownedConversation) return Response.json({ error: "Nie znaleziono rozmowy." }, { status: 404 });

    const { error: messageError } = await supabase.from("messages").delete().eq("conversation_id", id);
    if (messageError) throw messageError;
    const { data, error } = await supabase.from("conversations").delete().eq("id", id).eq("user_id", context.user.id).select("id");
    if (error) throw error;
    if (!data?.length) return Response.json({ error: "Nie znaleziono rozmowy." }, { status: 404 });
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Nie udało się usunąć rozmowy:", error);
    return Response.json({ error: "Nie udało się usunąć rozmowy z bazy." }, { status: 500 });
  }
}
