// December in Paris is UTC+1. Each door unlocks at local midnight.
const dayMs = 86_400_000;
const opening = Date.parse('2026-12-01T00:00:00+01:00');
const promotion = opening - dayMs;
const closing = Date.parse('2027-01-01T00:00:00+01:00');
const doorCount = 24;

export function adventCountdown(now: number) {
  if (now < promotion || now >= closing) return null;

  const available = Math.max(0, Math.min(doorCount, Math.floor((now - opening) / dayMs) + 1));
  const seconds = available < doorCount
    ? Math.ceil((opening + available * dayMs - now) / 1_000)
    : null;

  return { available, seconds };
}
