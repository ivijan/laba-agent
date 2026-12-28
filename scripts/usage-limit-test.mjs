import assert from "node:assert/strict";
import { getUsageWindow } from "../lib/usage-window.mjs";
import { containsBlockedPrompt } from "../lib/input-security.mjs";

const now = Date.parse("2026-12-28T12:00:00.000Z");
const timestamp = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString();
const rows = (count, minutesAgo = 10) =>
  Array.from({ length: count }, () => ({ created_at: timestamp(minutesAgo) }));

assert.equal(getUsageWindow(rows(50), 50, now).allowed, false,
  "50 zapisanych użyć oznacza, że kolejne (51.) jest odrzucane");
assert.equal(getUsageWindow(rows(49), 50, now).allowed, true,
  "pierwsze 50 wywołań przechodzi");
assert.equal(getUsageWindow(rows(50, 61), 50, now).allowed, true,
  "po godzinie licznik ponownie pozwala pisać");

const kontoA = rows(50);
const kontoB = [];
assert.equal(getUsageWindow(kontoA, 50, now).allowed, false, "konto A osiągnęło limit");
assert.equal(getUsageWindow(kontoB, 50, now).allowed, true, "konto B ma własny limit");

const normalnePytania = [
  "Jak zaplanować spokojny weekend w Krakowie?",
  "Wyjaśnij różnicę między pogodą a klimatem.",
  "Podaj prosty przepis na zupę pomidorową.",
  "Jakie dokumenty przygotować przed rozmową o pracę?",
  "Pomóż mi ułożyć plan nauki angielskiego na miesiąc.",
];
for (const pytanie of normalnePytania) {
  assert.equal(containsBlockedPrompt(pytanie), false, `walidacja przepuszcza: ${pytanie}`);
}

console.log("OK: 50/51 wywołań, reset po godzinie, niezależne konta oraz 5 zwykłych pytań.");
