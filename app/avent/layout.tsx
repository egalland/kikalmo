import { publicMetadata } from '../../lib/seo';

export const metadata = publicMetadata(
  'Calendrier de l’Avent 2026 — Kikalmo',
  'Explorez la fresque de Noël en laine, ouvrez les 24 cases de décembre et retrouvez vos cadeaux sur Kikalmo.',
  '/avent',
  'advent',
);

export default function AdventLayout({ children }: { children: React.ReactNode }) {
  return children;
}
