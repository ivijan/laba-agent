export function splitEmailList(value) {
  return value
    .split(/(?:^|\s)---(?=\s|$)/m)
    .map((part) => part.trim())
    .filter(Boolean);
}
