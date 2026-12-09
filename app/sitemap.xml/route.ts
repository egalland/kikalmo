import { SITE_ORIGIN } from '../../lib/seo';
export function GET() {
 const pages = ['/', '/quiz', '/regles-du-jeu', '/boutique', '/avent', '/confidentialite', '/mentions-legales'];
 return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(path=>`<url><loc>${SITE_ORIGIN}${path}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
