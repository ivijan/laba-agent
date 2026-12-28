import assert from "node:assert/strict";
import { evaluateDailyTokenWindow } from "../lib/daily-token-window.mjs";
import { warsawDayBounds } from "../lib/warsaw-day.mjs";

const now = new Date("2026-12-29T12:00:00.000Z");
const { start, end } = warsawDayBounds(now);
const yesterday = new Date(Date.parse(start) - 60_000).toISOString();
const todayRows = [
  { created_at: yesterday, input_tokens: 40_000, output_tokens: 10_000 },
  { created_at: new Date(Date.parse(start) + 60_000).toISOString(), input_tokens: 6_000, output_tokens: 3_900 },
];

assert.deepEqual(evaluateDailyTokenWindow(todayRows, 10_000, start, end), {
  usedTokens: 9_900,
  allowed: true,
}, "użycie z poprzedniego dnia nie wchodzi do dzisiejszego limitu");

todayRows.push({
  created_at: new Date(Date.parse(start) + 120_000).toISOString(),
  input_tokens: 100,
  output_tokens: 0,
});
assert.deepEqual(evaluateDailyTokenWindow(todayRows, 10_000, start, end), {
  usedTokens: 10_000,
  allowed: false,
}, "przy 10 000 tokenów następne wywołanie jest odrzucane");

console.log("OK: wczorajsze tokeny pominięte; przy 10 000 tokenów kolejne wywołanie zablokowane.");
