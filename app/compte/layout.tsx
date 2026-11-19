import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Mon compte — Kikalmo', robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
