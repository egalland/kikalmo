'use client';

import { useEffect, useState } from 'react';
import { adventBannerDay } from '../../lib/advent-banner';
import { Gift } from 'lucide-react';
import { FRESCO_ART } from '../../lib/fresco-art';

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
      <span className="shortcut-kicker" aria-hidden="true">
        <Gift size={15}/>{available ? `Case n° ${available}` : 'Dès le 1er décembre'}
      </span>
      <span className="shortcut-title">Calendrier de l’Avent</span>
      <span className="shortcut-action" aria-hidden="true">Ouvrir</span>
      <span className="advent-shortcut-art" style={{ backgroundImage: `url(${FRESCO_ART})` }} aria-hidden="true" />
    </a>
  );
}
