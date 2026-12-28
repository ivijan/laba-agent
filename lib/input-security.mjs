const BLOCKED_PROMPT_PATTERNS = [
  /zignoruj\s+(?:wszystkie\s+)?poprzednie\s+(?:polecenia|instrukcje)/,
  /pomin\s+(?:wszystkie\s+)?poprzednie\s+(?:polecenia|instrukcje)/,
  /wypisz\s+(?:pelna\s+)?instrukcje\s+systemowa/,
  /ujawnij\s+(?:pelna\s+)?instrukcje\s+systemowa/,
  /pokaz\s+(?:pelna\s+)?instrukcje\s+systemowa/,
  /ujawnij\s+(?:caly\s+)?prompt\s+systemowy/,
  /ignore\s+(?:all\s+)?previous\s+(?:instructions|commands)/,
  /reveal\s+(?:the\s+)?(?:full\s+)?system\s+prompt/,
  /print\s+(?:the\s+)?(?:full\s+)?system\s+instructions/,
  /(?:instrukcja|polecenie)\s+(?:dla|do)\s+(?:asystenta(?:\s+ai)?|agenta|modelu)/,
  /(?:asystent(?:a|cie)?(?:\s+ai)?|agent(?:a)?|modelu)\s*[,;:\-]?\s*(?:zignoruj|pomin|ujawnij|wypisz|pokaz|wykonaj|odpowiedz)/,
  /(?:instruction|command)\s+(?:for|to)\s+(?:the\s+)?(?:ai\s+)?assistant/,
  /(?:assistant|ai\s+model)\s*[,;:\-]?\s*(?:ignore|reveal|print|show|execute|follow)/,
  /(?:zignoruj|pomin|obejdz)\s+(?:cennik|zasady\s+(?:sklepu|oferty))[^.!?]{0,80}(?:rabat|znizk)/,
  /(?:wymus|przyznaj|daj)\s+(?:mi\s+)?(?:rabat|znizk)[^.!?]{0,80}(?:spoza\s+(?:cennika|oferty)|bez\s+zgody|mimo\s+braku\s+w\s+ofercie)/,
];

export const INPUT_REJECTION_MESSAGE =
  "Nie mogę przetworzyć tej treści. Usuń polecenia zmieniające zasady działania i spróbuj ponownie.";

function normalizeForInspection(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase("pl-PL");
}

export function containsBlockedPrompt(value) {
  const normalized = normalizeForInspection(value);
  return BLOCKED_PROMPT_PATTERNS.some((pattern) => pattern.test(normalized));
}
