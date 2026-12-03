import { utworzBriefing } from "@/lib/briefing";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Brak dostępu." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const triggerType = request.headers.has("x-vercel-cron-schedule") ? "cron" : "ręcznie";
    const briefing = await utworzBriefing(triggerType);
    return Response.json({ briefing }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Nie udało się utworzyć briefingu." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
