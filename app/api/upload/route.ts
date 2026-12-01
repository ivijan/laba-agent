import { hasSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

const MAX_CONTENT_LENGTH = 20_000;
const MAX_CHUNK_LENGTH = 800;

function splitParagraph(paragraph: string): string[] {
  if (paragraph.length <= MAX_CHUNK_LENGTH) return [paragraph];

  const sentences = paragraph.split(/(?<=[.!?])\s+/u).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (current && candidate.length > MAX_CHUNK_LENGTH) {
      chunks.push(current);
      current = sentence;
    } else {
      current = candidate;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export async function POST(request: Request) {
  if (!(await hasSession())) {
    return Response.json({ error: "Brak dostępu. Zaloguj się hasłem." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const title: string = typeof body?.title === "string" ? body.title.trim() : "";
  const content: string = typeof body?.content === "string" ? body.content.trim() : "";

  if (!title) return Response.json({ error: "Wpisz tytuł dokumentu." }, { status: 400 });
  if (!content) return Response.json({ error: "Wpisz treść dokumentu." }, { status: 400 });
  if (content.length > MAX_CONTENT_LENGTH) {
    return Response.json({ error: "Treść może mieć najwyżej 20 000 znaków." }, { status: 400 });
  }

  const paragraphs = content.split(/\n\s*\n+/u).map((part: string) => part.trim()).filter(Boolean);
  const chunks: string[] = paragraphs.flatMap((paragraph) => splitParagraph(paragraph));

  let supabase;
  try {
    supabase = getSupabase();
  } catch {
    return Response.json({ error: "Nie udało się połączyć z bazą wiedzy." }, { status: 500 });
  }

  let documentId: string | number | undefined;
  try {
    const { data: document, error: documentError } = await supabase
      .from("documents")
      .insert({ title })
      .select("id")
      .single();

    if (documentError || !document) throw new Error("Nie udało się zapisać dokumentu.");
    documentId = document.id as string | number;

    const { error: chunksError } = await supabase.from("chunks").insert(
      chunks.map((chunk, chunkIndex) => ({
        document_id: documentId,
        chunk_index: chunkIndex,
        content: chunk,
        embedding: null,
      })),
    );

    if (chunksError) throw new Error("Nie udało się zapisać fragmentów.");
    return Response.json({ title, chunks: chunks.length });
  } catch (error) {
    if (documentId !== undefined) {
      const { error: cleanupError } = await supabase.from("documents").delete().eq("id", documentId);
      if (cleanupError) console.error("Nie udało się usunąć niedokończonego dokumentu.");
    }
    console.error("Zapis dokumentu do bazy wiedzy nie powiódł się.", error);
    return Response.json({ error: "Nie udało się zapisać dokumentu. Spróbuj ponownie." }, { status: 500 });
  }
}
