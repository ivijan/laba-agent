const MEDIUM_PRIORITY = String.fromCharCode(0x015f) + "redni";
const PRIORITY_RANK = { wysoki: 0, [MEDIUM_PRIORITY]: 1, niski: 2 };

export function sortTriageCards(cards) {
  return cards
    .map((card, originalIndex) => ({ card, originalIndex }))
    .sort((a, b) => {
      const rank = (card) => card.error ? 4 : PRIORITY_RANK[card.result?.priority ?? ""] ?? 3;
      return rank(a.card) - rank(b.card) || a.originalIndex - b.originalIndex;
    })
    .map(({ card }) => card);
}
