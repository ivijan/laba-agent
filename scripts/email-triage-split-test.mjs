import assert from "node:assert/strict";
import { splitEmailList } from "../lib/split-email-list.mjs";

const inlineSeparated = "Od: Marta\nTemat: Warsztaty\nTreść pierwszego maila. --- Od: Tomasz\nTemat: Dostęp\nTreść drugiego maila. --- Od: Irena\nTemat: Reklamacja\nTreść trzeciego maila.";
const lineSeparated = "Od: A\nTemat: A\n---\nOd: B\nTemat: B";

assert.equal(splitEmailList(inlineSeparated).length, 3);
assert.equal(splitEmailList(lineSeparated).length, 2);
console.log("OK: maile rozdzielone w wierszu i osobną linią są dzielone poprawnie.");
