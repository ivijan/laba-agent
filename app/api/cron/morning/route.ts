import { czasBriefinguWarszawa, utworzBriefing } from "@/lib/briefing";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Brak dostępu." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const triggerType = request.headers.has("x-vercel-cron-schedule") ? "cron" : "ręcznie";
    const result = await utworzBriefing(triggerType);
    const briefing = result.briefing;
    const summary = {
      trigger: briefing.trigger_type,
      status: briefing.status,
      time: czasBriefinguWarszawa(briefing.created_at),
    };
    return Response.json({
      summary,
      ...(result.alreadyExists ? { message: "Dzisiejszy briefing cron już istnieje." } : {}),
      briefing,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Nie udało się utworzyć briefingu." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
