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

export async function pobierzPrasowke(): Promise<{ articles: BriefingArticle[]; error?: string }> {
  try {
    const url = new URL("https://news.google.com/rss/search");
    url.search = new URLSearchParams({ q: `${TEMAT_PRASOWKI} when:7d`, hl: "pl", gl: "PL", ceid: "PL:pl" }).toString();
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9_000) });
    if (!response.ok) return { articles: [], error: `Google News nie odpowiada (HTTP ${response.status}).` };
    const xml = await response.text();
    const articles = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].map(([, item]) => {
      const sourceMatch = item.match(/<source(?:\s[^>]*)?>([\s\S]*?)<\/source>/i);
      return { title: xmlTag(item, "title"), source: sourceMatch ? decodeXml(sourceMatch[1]) : "Nieznany serwis", date: xmlTag(item, "pubDate"), link: xmlTag(item, "link") };
    }).filter((article) => article.title && article.link).slice(0, 3);
    return { articles, ...(articles.length ? {} : { error: "Google News nie zwrócił wiadomości na podane tematy z ostatnich 7 dni." }) };
  } catch {
    return { articles: [], error: "Nie udało się połączyć z Google News." };
  }
}

export async function utworzBriefing(triggerType: "ręcznie" | "cron" | "webhook") {
  if (!process.env.SUPABASE_SECRET_KEY) throw new Error("Brak zmiennej SUPABASE_SECRET_KEY.");
  if (!isModelConfigured()) throw new Error("Brak zmiennej OPENROUTER_API_KEY.");

  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [weather, eur, usd, press] = await Promise.all([
    pobierzPogode("Warszawa", date).catch(() => ({ error: "Open-Meteo nie odpowiedział." })),
    pobierzKursWaluty("EUR").catch(() => ({ error: "NBP nie odpowiedział dla EUR." })),
    pobierzKursWaluty("USD").catch(() => ({ error: "NBP nie odpowiedział dla USD." })),
    pobierzPrasowke(),
  ]);
  const sources = { weather, currency: { EUR: eur, USD: usd }, press: press.articles, errors: [weather.error, eur.error, usd.error, press.error].filter(Boolean) };
  const promptSources = {
    pogoda: weather,
    kursy: { EUR: eur, USD: usd },
    wiadomosci: press.articles.map(({ title, source, date }) => ({ title, source, date })),
    braki: sources.errors,
  };
  let summary: string;
  try {
    const result = await generateText({
      model: briefingModel(),
      instructions: "Napisz po polsku dokładnie 4–5 zdań porannego briefingu. Korzystaj wyłącznie z przekazanych danych, niczego nie dopowiadaj. Jeśli brakuje danych źródła lub wiadomości, napisz wprost, czego brakuje. Nie podawaj linków.",
      prompt: JSON.stringify(promptSources),
      timeout: { totalMs: 50_000 },
    });
    summary = result.text.trim();
    if (!summary) throw new Error("Model nie zwrócił treści briefingu.");
  } catch {
    throw new Error("Nie udało się przygotować podsumowania briefingu przez model.");
  }

  const links = press.articles.length ? `\n\nWiadomości:\n${press.articles.map((article) => `- ${article.title} — ${article.source}, ${article.date}: ${article.link}`).join("\n")}` : "";
  const content = `${summary}${links}`;
  try {
    const supabase = createBriefingsClient();
    const { data, error } = await supabase.from("briefings").insert({ content, status: "ok", trigger_type: triggerType, sources }).select("id,created_at,content,status,trigger_type,sources").single();
    if (error || !data) throw new Error("Nie udało się zapisać briefingu w tabeli briefings.");
    return data;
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
