import "server-only";
import { generateText } from "ai";
import { briefingModel, isModelConfigured } from "@/lib/model";
import { pobierzKursWaluty, pobierzPogode } from "@/lib/tools";
import { createBriefingsClient } from "@/lib/supabase/admin";

const TEMAT_PRASOWKI = '"sztuczna inteligencja" IT OR języki programowania OR programowanie OR "gry wideo" OR gaming';

export type BriefingArticle = { title: string; source: string; date: string; link: string };

function decodeXml(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16))).trim();
}

function xmlTag(item: string, name: string) {
  const match = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? decodeXml(match[1]) : "";
}

export async function pobierzPrasowke(): Promise<{ articles: BriefingArticle[]; available: boolean; error?: string }> {
  try {
    const url = new URL("https://news.google.com/rss/search");
    url.search = new URLSearchParams({ q: `${TEMAT_PRASOWKI} when:7d`, hl: "pl", gl: "PL", ceid: "PL:pl" }).toString();
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9_000) });
    if (!response.ok) return { articles: [], available: false, error: `Google News nie odpowiada (HTTP ${response.status}).` };
    const xml = await response.text();
    const articles = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].map(([, item]) => {
      const sourceMatch = item.match(/<source(?:\s[^>]*)?>([\s\S]*?)<\/source>/i);
      return { title: xmlTag(item, "title"), source: sourceMatch ? decodeXml(sourceMatch[1]) : "Nieznany serwis", date: xmlTag(item, "pubDate"), link: xmlTag(item, "link") };
    }).filter((article) => article.title && article.link).slice(0, 3);
    return { articles, available: true, ...(articles.length ? {} : { error: "Brak wiadomości z ostatnich 7 dni na wybrane tematy." }) };
  } catch {
    return { articles: [], available: false, error: "Nie udało się połączyć z Google News." };
  }
}

type SourceFetch<T> = { data: T; fetchedAt: string };

async function pobierzZCzasem<T>(fetcher: () => Promise<T>, fallback: T): Promise<SourceFetch<T>> {
  try {
    const data = await fetcher();
    return { data, fetchedAt: new Date().toISOString() };
  } catch {
    return { data: fallback, fetchedAt: new Date().toISOString() };
  }
}

function dzienWarszawski(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function poczatekDniaUtc(dzien: string) {
  const [year, month, day] = dzien.split("-").map(Number);
  const reference = new Date(Date.UTC(year, month - 1, day, 12));
  const offset = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Warsaw",
    timeZoneName: "shortOffset",
  }).formatToParts(reference).find(({ type }) => type === "timeZoneName")?.value;
  const match = offset?.match(/^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/);
  if (!match) throw new Error("Nie udało się ustalić strefy czasowej Europe/Warsaw.");
  const minutes = Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  const offsetMs = (match[1] === "-" ? -minutes : minutes) * 60_000;
  return new Date(Date.UTC(year, month - 1, day) - offsetMs);
}

export function czasBriefinguWarszawa(utcTimestamp: string) {
  return `${new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(utcTimestamp))} (Europe/Warsaw)`;
}

async function zapiszBriefing(content: string, status: "ok" | "częściowy" | "błąd", triggerType: "ręcznie" | "cron" | "webhook", sources: unknown) {
  const supabase = createBriefingsClient();
  const createdAt = new Date().toISOString();
  const contentWithTime = `${content}\n\nUtworzono: ${czasBriefinguWarszawa(createdAt)}`;
  const { data, error } = await supabase.from("briefings").insert({ created_at: createdAt, content: contentWithTime, status, trigger_type: triggerType, sources }).select("id,created_at,content,status,trigger_type,sources").single();
  if (error || !data) throw new Error("Nie udało się zapisać briefingu w tabeli briefings.");
  return data;
}

export async function pobierzWebhookPoEventId(eventId: string) {
  const supabase = createBriefingsClient();
  const { data, error } = await supabase.from("briefings")
    .select("id,created_at,content,status,trigger_type,sources,event_id")
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw new Error("Nie udało się sprawdzić, czy to zdarzenie webhook było już obsłużone.");
  return data;
}

export async function zarezerwujZdarzenieWebhook(eventId: string, event: unknown) {
  const supabase = createBriefingsClient();
  const createdAt = new Date().toISOString();
  const { data, error } = await supabase.from("briefings").insert({
    created_at: createdAt,
    content: "Przyjęto zdarzenie. Trwa przygotowanie reakcji.",
    status: "przetwarzanie",
    trigger_type: "webhook",
    sources: event,
    event_id: eventId,
  }).select("id,created_at,content,status,trigger_type,sources,event_id").single();

  if (error?.code === "23505") {
    const existing = await pobierzWebhookPoEventId(eventId);
    if (existing) return { briefing: existing, duplicate: true };
  }
  if (error || !data) throw new Error("Nie udało się zarejestrować zdarzenia webhook w tabeli briefings.");
  return { briefing: data, duplicate: false };
}

export async function zapiszReakcjeWebhook(briefingId: number | string, content: string) {
  const supabase = createBriefingsClient();
  const { data: current, error: readError } = await supabase.from("briefings").select("created_at").eq("id", briefingId).single();
  if (readError || !current) throw new Error("Nie udało się odczytać zarejestrowanego zdarzenia webhook.");
  const contentWithTime = `${content}\n\nUtworzono: ${czasBriefinguWarszawa(current.created_at)}`;
  const { data, error } = await supabase.from("briefings")
    .update({ content: contentWithTime, status: "ok" })
    .eq("id", briefingId)
    .select("id,created_at,content,status,trigger_type,sources,event_id")
    .single();
  if (error || !data) throw new Error("Nie udało się zapisać reakcji webhook w tabeli briefings.");
  return data;
}

export async function oznaczWebhookBlad(briefingId: number | string, reason: string) {
  const supabase = createBriefingsClient();
  const { data: current, error: readError } = await supabase.from("briefings").select("created_at").eq("id", briefingId).single();
  if (readError || !current) throw new Error("Nie udało się zaktualizować wpisu webhook.");
  const content = `Nie udało się przygotować reakcji na zdarzenie. ${reason}\n\nUtworzono: ${czasBriefinguWarszawa(current.created_at)}`;
  const { error } = await supabase.from("briefings").update({ content, status: "błąd" }).eq("id", briefingId);
  if (error) throw new Error("Nie udało się zapisać błędu reakcji webhook.");
}

export async function utworzBriefing(triggerType: "ręcznie" | "cron" | "webhook") {
  if (!process.env.SUPABASE_SECRET_KEY) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");

  const startedAt = new Date();
  const date = dzienWarszawski(startedAt);
  if (triggerType === "cron") {
    const todayStart = poczatekDniaUtc(date);
    const tomorrowStart = poczatekDniaUtc(dzienWarszawski(new Date(todayStart.getTime() + 36 * 60 * 60 * 1000)));
    const supabase = createBriefingsClient();
    const { data: existing, error } = await supabase.from("briefings")
      .select("id,created_at,content,status,trigger_type,sources")
      .eq("trigger_type", "cron")
      .gte("created_at", todayStart.toISOString())
      .lt("created_at", tomorrowStart.toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error("Nie udało się sprawdzić, czy dzisiejszy briefing cron już istnieje.");
    if (existing) return { briefing: existing, alreadyExists: true };
  }
  const [weatherResult, eurResult, usdResult, pressResult] = await Promise.all([
    pobierzZCzasem(() => pobierzPogode("Warszawa", date), { error: "Open-Meteo nie odpowiedział." }),
    pobierzZCzasem(() => pobierzKursWaluty("EUR"), { error: "NBP nie odpowiedział dla EUR." }),
    pobierzZCzasem(() => pobierzKursWaluty("USD"), { error: "NBP nie odpowiedział dla USD." }),
    pobierzZCzasem(pobierzPrasowke, { articles: [], available: false, error: "Google News nie odpowiedział." }),
  ]);
  const { data: weather, fetchedAt: weatherFetchedAt } = weatherResult;
  const { data: eur, fetchedAt: eurFetchedAt } = eurResult;
  const { data: usd, fetchedAt: usdFetchedAt } = usdResult;
  const { data: press, fetchedAt: pressFetchedAt } = pressResult;
  const failures = [
    ...(weather.error ? [`Pogoda (Open-Meteo): ${weather.error}`] : []),
    ...(eur.error ? [`Kurs EUR (NBP): ${eur.error}`] : []),
    ...(usd.error ? [`Kurs USD (NBP): ${usd.error}`] : []),
    ...(!press.available || !press.articles.length ? [`Prasówka (Google News): ${press.error ?? "brak wiadomości"}`] : []),
  ];
  const sources = {
    weather: { source: "Open-Meteo", dataDate: date, fetchedAt: weatherFetchedAt, data: weather },
    currency: {
      EUR: { source: "NBP, tabela A", dataDate: eur.dataKursu ?? null, fetchedAt: eurFetchedAt, data: eur },
      USD: { source: "NBP, tabela A", dataDate: usd.dataKursu ?? null, fetchedAt: usdFetchedAt, data: usd },
    },
    press: { source: "Google News RSS", fetchedAt: pressFetchedAt, articles: press.articles, error: press.error },
    missing: failures,
  };
  const hasData = !weather.error || !eur.error || !usd.error || press.articles.length > 0;
  if (!hasData) {
    const causes = failures.length ? failures.join("; ") : "Żadne źródło nie dostarczyło danych.";
    try {
      return { briefing: await zapiszBriefing(`Nie udało się przygotować briefingu. ${causes}`, "błąd", triggerType, sources), alreadyExists: false };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Brak zmiennej")) throw error;
      throw new Error("Nie udało się zapisać informacji o błędzie briefingu w bazie Supabase.");
    }
  }
  if (!isModelConfigured()) throw new Error("Brak zmiennej OPENROUTER_API_KEY.");

  const promptSources = {
    pogoda: weather.error ? { brak: weather.error } : {
      miasto: weather.miasto,
      data: weather.dzien,
      opis: weather.opis,
      temperaturaMinC: weather.temperaturaMinC,
      temperaturaMaxC: weather.temperaturaMaxC,
      prawdopodobienstwoOpadowProc: weather.prawdopodobienstwoOpadowProc,
      wiatrMaxKmh: weather.wiatrMaxKmh,
    },
    kursy: {
      EUR: eur.error ? { brak: eur.error } : { kursPLN: eur.kursPLN, dataKursu: eur.dataKursu },
      USD: usd.error ? { brak: usd.error } : { kursPLN: usd.kursPLN, dataKursu: usd.dataKursu },
    },
    wiadomosci: press.articles.map(({ title, source, date }) => ({ title, source, date })),
    braki: failures,
  };
  let summary: string;
  try {
    const result = await generateText({
      model: briefingModel(),
      instructions: "Napisz po polsku dokładnie 4–5 zdań porannego briefingu. Używaj wyłącznie przekazanych wartości i faktów, nie wyliczaj ani nie zgaduj brakujących danych. Jeśli brakuje danych, nazwij dokładnie brakujące źródło. Nie podawaj linków.",
      prompt: JSON.stringify(promptSources),
      timeout: { totalMs: 50_000 },
    });
    summary = result.text.trim();
    if (!summary) throw new Error("Model nie zwrócił treści briefingu.");
  } catch {
    throw new Error("Nie udało się przygotować podsumowania briefingu przez model.");
  }

  const missingNote = failures.length ? `\n\nBrak danych: ${failures.join("; ")}.` : "";
  const links = press.articles.length ? `\n\nWiadomości:\n${press.articles.map((article) => `- ${article.title} — ${article.source}, ${article.date}: ${article.link}`).join("\n")}` : "";
  const content = `${summary}${missingNote}${links}`;
  const status = failures.length ? "częściowy" : "ok";
  try {
    return { briefing: await zapiszBriefing(content, status, triggerType, sources), alreadyExists: false };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Brak zmiennej")) throw error;
    throw new Error("Nie udało się zapisać briefingu w bazie Supabase.");
  }
}

export async function pobierzOstatniBriefing() {
  const supabase = createBriefingsClient();
  const { data, error } = await supabase.from("briefings").select("id,created_at,content,status,trigger_type,sources").order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Nie udało się odczytać briefingu z bazy Supabase.");
  return data;
}

export async function pobierzHistorieBriefingow() {
  const supabase = createBriefingsClient();
  const { data, error } = await supabase.from("briefings")
    .select("id,created_at,content,status,trigger_type")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error("Nie udało się odczytać historii briefingów z bazy Supabase.");
  return data ?? [];
}
