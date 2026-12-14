'use client';

import { useEffect, useState } from 'react';
import { adventBannerDay } from '../../lib/advent-banner';
import { Gift } from 'lucide-react';

export default function AdventBanner() {
  const [available, setAvailable] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setAvailable(adventBannerDay(Date.now()));
    update();
    const timer = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  if (available === null) return null;
  return (
    <a className="lobby-shortcut advent-shortcut" href="/avent">
      <span className="advent-shortcut-date">
        <Gift className="advent-shortcut-icon" size={17} aria-hidden="true" />
        <span>{available === 0 ? 'Dès le 1ᵉʳ décembre' : available === 24 ? '24 cases' : 'Jour ' + available}</span>
      </span>
      <span className="advent-shortcut-title">Calendrier de l’Avent</span>
    </a>
  );
}
