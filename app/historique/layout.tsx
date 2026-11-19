import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Mes parties — Kikalmo',
  robots: { index: false, follow: false },
};

export default function HistoryLayout({ children }: { children: ReactNode }) {
  return children;
}
