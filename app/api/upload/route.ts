import { embedMany } from "ai";
import { hasSession } from "@/lib/session";
import { embeddingModel } from "@/lib/model";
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
  let embeddingFailed = false;
  try {
    const { data: pendingChunks, error: pendingChunksError } = await supabase
      .from("chunks")
      .select("id, content")
      .is("embedding", null);
    if (pendingChunksError) throw new Error("Nie udało się sprawdzić brakujących embeddingów.");

    const { data: document, error: documentError } = await supabase
      .from("documents")
      .insert({ title })
      .select("id")
      .single();

    if (documentError || !document) throw new Error("Nie udało się zapisać dokumentu.");
    documentId = document.id as string | number;

    embeddingFailed = true;
    const texts = [
      ...chunks,
      ...(pendingChunks ?? []).map((chunk: { id: string | number; content: string }) => chunk.content),
    ];
    const { embeddings } = await embedMany({
      model: embeddingModel(),
      values: texts,
    });
    if (
      embeddings.length !== texts.length ||
      embeddings.some((embedding) => embedding.length === 0 || embedding.some((value) => !Number.isFinite(value)))
    ) {
      throw new Error("Niekompletny wynik embeddingów.");
    }
    embeddingFailed = false;

    const newEmbeddings = embeddings.slice(0, chunks.length);
    const pendingWithEmbeddings = (pendingChunks ?? []).map(
      (chunk: { id: string | number; content: string }, index: number) => ({
        ...chunk,
        embedding: embeddings[chunks.length + index],
      }),
    );

    const { error: chunksError } = await supabase.from("chunks").insert(
      chunks.map((chunk, chunkIndex) => ({
        document_id: documentId,
        chunk_index: chunkIndex,
        content: chunk,
        embedding: newEmbeddings[chunkIndex],
      })),
    );

    if (chunksError) throw new Error("Nie udało się zapisać fragmentów.");

    for (const chunk of pendingWithEmbeddings) {
      const { error: updateError } = await supabase
        .from("chunks")
        .update({ embedding: chunk.embedding })
        .eq("id", chunk.id)
        .is("embedding", null);
      if (updateError) throw new Error("Nie udało się uzupełnić brakujących embeddingów.");
    }

    return Response.json({ title, chunks: chunks.length });
  } catch (error) {
    if (documentId !== undefined) {
      const { error: chunksCleanupError } = await supabase.from("chunks").delete().eq("document_id", documentId);
      if (chunksCleanupError) console.error("Nie udało się usunąć niedokończonych fragmentów dokumentu.");
      const { error: cleanupError } = await supabase.from("documents").delete().eq("id", documentId);
      if (cleanupError) console.error("Nie udało się usunąć niedokończonego dokumentu.");
    }
    console.error("Zapis dokumentu do bazy wiedzy nie powiódł się.", error);
    return Response.json({
      error: embeddingFailed
        ? "Nie udało się utworzyć embeddingów. Dokument nie został zapisany. Sprawdź konfigurację modelu i spróbuj ponownie."
        : "Nie udało się zapisać kompletnego dokumentu w bazie wiedzy. Spróbuj ponownie.",
    }, { status: 500 });
  }
}
