export type TokenPrice = { inputPerMillion: number; outputPerMillion: number };

// Szacunek USD za milion tokenów. Stawki bazowe OpenRouter, bez cache i narzutów dostawcy.
export const MODEL_PRICES: Record<string, TokenPrice> = {
  "google/gemini-3.8-flash": { inputPerMillion: 0.75, outputPerMillion: 3.75 },
  "openai/text-embedding-3-small": { inputPerMillion: 0.02, outputPerMillion: 0 },
};

export function estimateUsageCost(model: string | null, input: number, output: number): number | null {
  if (!model || !MODEL_PRICES[model]) return null;
  const price = MODEL_PRICES[model];
  return (input * price.inputPerMillion + output * price.outputPerMillion) / 1_000_000;
}
