import assert from "node:assert/strict";
import { sortTriageCards } from "../app/email-triage/sort-cards.mjs";

const sample = [
  { id: "low", result: { priority: "niski" } },
  { id: "error", error: "Nie udało się przeanalizować tego maila." },
  { id: "urgent", result: { priority: "wysoki" } },
];

const sorted = sortTriageCards(sample).map((card) => card.id);
assert.deepEqual(sorted, ["urgent", "low", "error"]);
console.log("OK: mail pilny przed mało ważnym, karta błędu na końcu.");
