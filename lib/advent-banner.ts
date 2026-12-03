// December in Paris is UTC+1. The lobby follows the same local day as the calendar.
const dayMs = 86_400_000;
const opening = Date.parse('2026-12-01T00:00:00+01:00');
const promotion = opening - dayMs;
const closing = Date.parse('2027-01-01T00:00:00+01:00');

export function adventBannerDay(now: number) {
  if (now < promotion || now >= closing) return null;
  return Math.max(0, Math.min(24, Math.floor((now - opening) / dayMs) + 1));
}
