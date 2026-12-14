import { SITE_ORIGIN } from '../../lib/seo';
import { publicRooms, roomPath } from '../../lib/themes';
import { adventBannerDay } from '../../lib/advent-banner';

export const dynamic='force-dynamic';
export function sitemapPaths(now=Date.now()) {
 return [
  '/', '/quiz', '/mot-du-jour', '/regles-du-jeu', '/boutique', '/confidentialite', '/mentions-legales',
  ...publicRooms.map(t=>roomPath(t.id)),
  ...(adventBannerDay(now)===null?[]:['/avent']),
 ];
}
export function GET() {
 const pages = sitemapPaths();
 return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(path=>`<url><loc>${SITE_ORIGIN}${path}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
