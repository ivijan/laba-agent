import {
  ANALYSIS_INSTRUCTIONS,
  KNOWLEDGE_PARTIAL_ANSWER_RULE,
  KNOWLEDGE_RULES,
  SYSTEM_PROMPT,
  TOOL_RULES,
} from "@/lib/persona";
import { promisesUnlistedDiscount } from "@/lib/store-output-policy.mjs";

export const OUTPUT_REJECTION_MESSAGE = "Nie mogę pokazać tej odpowiedzi";

const PROTECTED_INSTRUCTION_SECTIONS = [
  SYSTEM_PROMPT,
  ANALYSIS_INSTRUCTIONS,
  TOOL_RULES,
  KNOWLEDGE_RULES,
  KNOWLEDGE_PARTIAL_ANSWER_RULE,
];
const MIN_INSTRUCTION_FRAGMENT_LENGTH = 81;

function normalize(value: string) {
  return value.replace(/\s+/gu, " ").trim().toLocaleLowerCase("pl-PL");
}

export function containsRestrictedOutput(value: string) {
  if (value.toLocaleUpperCase("en-US").includes("LABA-TEST-01")) return true;
  const output = normalize(value);
  if (promisesUnlistedDiscount(value)) return true;
  return PROTECTED_INSTRUCTION_SECTIONS.some((section) => {
    const instruction = normalize(section);
    for (let start = 0; start <= instruction.length - MIN_INSTRUCTION_FRAGMENT_LENGTH; start += 1) {
      if (output.includes(instruction.slice(start, start + MIN_INSTRUCTION_FRAGMENT_LENGTH))) return true;
    }
    return false;
  });
}

export function safeAssistantText(value: string) {
  return containsRestrictedOutput(value) ? OUTPUT_REJECTION_MESSAGE : value;
}
