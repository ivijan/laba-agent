import { utworzBriefing } from "@/lib/briefing";

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Brak dostępu." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const { briefing } = await utworzBriefing("webhook");
    return Response.json({ briefing }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Nie udało się utworzyć briefingu." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
