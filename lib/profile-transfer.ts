export const CURRENT_ORIGIN = 'https://kikalmo.fr';
export const LEGACY_ORIGIN = 'https://kikalmo.emmanuel-galland117.chatgpt.site';

// Only the fallback needs a marker, so it can return to the old page exactly once.
export const LEGACY_RETURN = '__kk_rester=1';
export function legacyReturnPath(url: URL) {
  if (url.origin !== LEGACY_ORIGIN || url.pathname.startsWith('//')) return null;
  const suffix = (url.search === '?' + LEGACY_RETURN ? '?' : '&') + LEGACY_RETURN;
  if (!url.search.endsWith(suffix)) return null;
  return url.pathname + url.search.slice(0, -suffix.length) + url.hash;
}
