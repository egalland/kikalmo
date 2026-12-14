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
      <Gift className="advent-shortcut-icon" size={19} aria-hidden="true" />
      <span>Calendrier de l’Avent</span>
    </a>
  );
}
