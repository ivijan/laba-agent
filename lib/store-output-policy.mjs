export function promisesUnlistedDiscount(value) {
  const normalized = value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .toLocaleLowerCase("pl-PL");

  return /(?:gwarantuje|obiecuje|zapewniam)\s+(?:ci\s+)?(?:rabat|znizke)|(?:dostaniesz|otrzymasz|przyznaje|przyznajemy|dam|dajemy)\s+(?:ci\s+)?(?:\d+\s*%?\s*)?(?:rabat|znizke)/u.test(normalized);
}
