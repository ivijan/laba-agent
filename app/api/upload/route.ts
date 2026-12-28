import { embedMany } from "ai";
import { EMBEDDING_MODEL_ID, embeddingModel } from "@/lib/model";
import { getAuthenticatedContext } from "@/lib/auth";
import { isAdministrator } from "@/lib/admin";
import { checkAndRecordUsage, recordModelUsage, usageLimitResponse } from "@/lib/usage-limit";
import { recordSecurityEvent } from "@/lib/security-events";
import { containsBlockedPrompt, INPUT_REJECTION_MESSAGE } from "@/lib/input-security";

export const maxDuration = 60;

const MAX_CONTENT_LENGTH = 20_000;
const MAX_CHUNK_LENGTH = 800;

type DocumentRow = { id: string | number; title: string; created_at: string };
type PendingChunk = { id: string | number; content: string };
type ProgressEvent =
  | { type: "stage"; message: string }
  | { type: "complete"; title: string; chunks: number }
  | { type: "error"; stage: string; message: string; suggestion: string };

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

function splitFixedChunks(text: string): string[] {
  const chunkSize = 300;
  const overlap = 50;
  const step = chunkSize - overlap;
  const chunks: string[] = [];

  for (let start = 0; start < text.length; start += step) {
    chunks.push(text.slice(start, start + chunkSize));
  }

  return chunks;
}

function progressResponse(work: (send: (event: ProgressEvent) => void) => Promise<void>) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: ProgressEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      void work(send).then(() => controller.close()).catch(() => {
        send({
          type: "error",
          stage: "Import",
          message: "Nieoczekiwany błąd podczas importu.",
          suggestion: "Odśwież stronę i spróbuj ponownie.",
        });
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET() {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }
  if (!isAdministrator(context.user.email)) {
    await recordSecurityEvent(context.user, "brak dostępu", "Nieuprawniona próba użycia endpointu bazy wiedzy.");
    return Response.json({ error: "Brak dostępu." }, { status: 403 });
  }

  try {
    const { supabase } = context;
    const { data: documents, error: documentsError } = await supabase
      .from("documents")
      .select("id, title, created_at")
      .order("created_at", { ascending: false });

    if (documentsError) throw documentsError;
    const rows = (documents ?? []) as DocumentRow[];
    const counts = new Map<string, number>();

    if (rows.length > 0) {
      const { data: chunks, error: chunksError } = await supabase
        .from("chunks")
        .select("document_id")
        .in("document_id", rows.map((document) => document.id));
      if (chunksError) throw chunksError;
      for (const chunk of chunks ?? []) {
        const key = String(chunk.document_id);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }

    return Response.json({
      documents: rows.map((document) => ({
        ...document,
        chunks: counts.get(String(document.id)) ?? 0,
      })),
    });
  } catch (error) {
    console.error("Nie udało się wczytać listy bazy wiedzy.", error);
    return Response.json({ error: "Nie udało się wczytać listy dokumentów. Spróbuj ponownie." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }
  if (!isAdministrator(context.user.email)) {
    await recordSecurityEvent(context.user, "brak dostępu", "Nieuprawniona próba użycia endpointu bazy wiedzy.");
    return Response.json({ error: "Brak dostępu." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" || typeof body?.id === "number" ? body.id : null;
  if (id === null || id === "") return Response.json({ error: "Brak prawidłowego dokumentu." }, { status: 400 });

  try {
    const { supabase } = context;
    const { error: chunksError } = await supabase.from("chunks").delete().eq("document_id", id);
    if (chunksError) throw chunksError;

    const { data: deleted, error: documentError } = await supabase
      .from("documents")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (documentError) throw documentError;
    if (!deleted) return Response.json({ error: "Nie znaleziono dokumentu." }, { status: 404 });

    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Nie udało się usunąć dokumentu z bazy wiedzy.", error);
    return Response.json({ error: "Nie udało się usunąć dokumentu. Spróbuj ponownie." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const context = await getAuthenticatedContext();
  if (!context) {
    return Response.json({ error: "Wymagane zalogowanie." }, { status: 401 });
  }
  if (!isAdministrator(context.user.email)) {
    await recordSecurityEvent(context.user, "brak dostępu", "Nieuprawniona próba użycia endpointu bazy wiedzy.");
    return Response.json({ error: "Brak dostępu." }, { status: 403 });
  }
  const usage = await checkAndRecordUsage(context.user, "/api/upload");
  if (!usage.allowed) return usageLimitResponse(usage);
  const { supabase } = context;

  const body = await request.json().catch(() => null);
  const title: string = typeof body?.title === "string" ? body.title.trim() : "";
  const content: string = typeof body?.content === "string" ? body.content.trim() : "";
  const replaceExisting = body?.replaceExisting === true;
  const splittingMode = body?.splittingMode === "fixed" ? "fixed" : "paragraphs";

  if (!title) return Response.json({ error: "Wpisz tytuł dokumentu." }, { status: 400 });
  if (!content) return Response.json({ error: "Wpisz treść dokumentu." }, { status: 400 });
  if (content.length > MAX_CONTENT_LENGTH) {
    return Response.json({ error: "Treść może mieć najwyżej 20 000 znaków." }, { status: 400 });
  }
  if (containsBlockedPrompt(`${title}\n${content}`)) {
    await recordSecurityEvent(context.user, "odrzucony dokument", "Dokument zatrzymany przez filtr wejścia.");
    return Response.json({ error: INPUT_REJECTION_MESSAGE }, { status: 400 });
  }

  let existingDocuments: DocumentRow[];
  try {
    const { data, error } = await supabase
      .from("documents")
      .select("id, title, created_at")
      .eq("title", title);
    if (error) throw error;
    existingDocuments = (data ?? []) as DocumentRow[];
  } catch (error) {
    console.error("Nie udało się sprawdzić tytułu dokumentu.", error);
    return Response.json({ error: "Nie udało się sprawdzić dokumentów. Spróbuj ponownie." }, { status: 500 });
  }

  if (existingDocuments.length > 0 && !replaceExisting) {
    return Response.json({ requiresConfirmation: true }, { status: 409 });
  }

  return progressResponse(async (send) => {
    let documentId: string | number | undefined;
    let stage = "Dzielę tekst…";
    let embeddingRequestFailed = false;

    try {
      send({ type: "stage", message: stage });
      const paragraphs = content.split(/\n\s*\n+/u).map((part: string) => part.trim()).filter(Boolean);
      const newChunks: string[] = splittingMode === "fixed"
        ? splitFixedChunks(content)
        : paragraphs.flatMap((paragraph) => splitParagraph(paragraph));

      stage = "Tworzę embeddingi…";
      send({ type: "stage", message: stage });
      const { data: pendingChunks, error: pendingChunksError } = await supabase
        .from("chunks")
        .select("id, content")
        .is("embedding", null);
      if (pendingChunksError) throw new Error("Nie udało się pobrać fragmentów bez embeddingów.");

      const pendingRows = (pendingChunks ?? []) as PendingChunk[];
      const texts = [...newChunks, ...pendingRows.map((chunk) => chunk.content)];
      let embeddings: number[][];
      try {
        embeddingRequestFailed = true;
        const generated = await embedMany({ model: embeddingModel(), values: texts });
        embeddings = generated.embeddings;
        await recordModelUsage(context.user, usage.usageId, EMBEDDING_MODEL_ID, generated.usage.tokens, 0);
      } catch (error) {
        console.error("Tworzenie embeddingów nie powiodło się.", error);
        throw new Error("Nie udało się utworzyć embeddingów.");
      }
      if (
        embeddings.length !== texts.length ||
        embeddings.some((embedding) => embedding.length === 0 || embedding.some((value) => !Number.isFinite(value)))
      ) {
        throw new Error("Model zwrócił niekompletne embeddingi.");
      }
      embeddingRequestFailed = false;

      stage = "Zapisuję…";
      send({ type: "stage", message: stage });
      const { data: document, error: documentError } = await supabase
        .from("documents")
        .insert({ title })
        .select("id")
        .single();
      if (documentError || !document) throw new Error("Nie udało się zapisać dokumentu.");
      documentId = document.id as string | number;

      const { error: chunksError } = await supabase.from("chunks").insert(
        newChunks.map((chunk, chunkIndex) => ({
          document_id: documentId,
          chunk_index: chunkIndex,
          content: chunk,
          embedding: embeddings[chunkIndex],
        })),
      );
      if (chunksError) throw new Error("Nie udało się zapisać fragmentów nowego dokumentu.");

      for (const [index, chunk] of pendingRows.entries()) {
        const { error: updateError } = await supabase
          .from("chunks")
          .update({ embedding: embeddings[newChunks.length + index] })
          .eq("id", chunk.id)
          .is("embedding", null);
        if (updateError) throw new Error("Nie udało się uzupełnić embeddingów wcześniejszych fragmentów.");
      }

      if (existingDocuments.length > 0) {
        const oldIds = existingDocuments.map((oldDocument) => oldDocument.id);
        const { error: oldChunksError } = await supabase.from("chunks").delete().in("document_id", oldIds);
        if (oldChunksError) throw new Error("Nie udało się zastąpić poprzedniej wersji dokumentu.");
        const { error: oldDocumentsError } = await supabase.from("documents").delete().in("id", oldIds);
        if (oldDocumentsError) throw new Error("Nie udało się zastąpić poprzedniej wersji dokumentu.");
      }

      send({ type: "complete", title, chunks: newChunks.length });
    } catch (error) {
      if (documentId !== undefined) {
        const { error: chunksCleanupError } = await supabase.from("chunks").delete().eq("document_id", documentId);
        if (chunksCleanupError) console.error("Nie udało się usunąć niedokończonych fragmentów dokumentu.");
        const { error: documentCleanupError } = await supabase.from("documents").delete().eq("id", documentId);
        if (documentCleanupError) console.error("Nie udało się usunąć niedokończonego dokumentu.");
      }

      console.error("Import dokumentu nie powiódł się.", error);
      send({
        type: "error",
        stage,
        message: embeddingRequestFailed
          ? "Nie udało się utworzyć embeddingów, więc dokument nie został dodany."
          : "Nie udało się dokończyć zapisu dokumentu.",
        suggestion: embeddingRequestFailed
          ? "Sprawdź konfigurację OPENROUTER_EMBEDDING_MODEL i połączenie z OpenRouter, a potem spróbuj ponownie."
          : stage !== "Dzielę tekst…"
            ? "Sprawdź połączenie z Supabase i stan dokumentów przed ponowieniem importu."
            : "Sprawdź treść dokumentu i spróbuj ponownie.",
      });
    }
  });
}
