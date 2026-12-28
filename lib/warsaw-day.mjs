function dateParts(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function localMidnightUtc(year, month, day) {
  const utcNoon = Date.UTC(year, month - 1, day, 12);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(utcNoon));
  const values = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
  const representedUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
  const offset = representedUtc - utcNoon;
  return new Date(Date.UTC(year, month - 1, day) - offset);
}

export function warsawDayBounds(now = new Date()) {
  const parts = dateParts(now);
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const start = localMidnightUtc(year, month, day);
  const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
  const end = localMidnightUtc(nextDate.getUTCFullYear(), nextDate.getUTCMonth() + 1, nextDate.getUTCDate());
  return { start: start.toISOString(), end: end.toISOString(), resetAt: end };
}
