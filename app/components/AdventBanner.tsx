'use client';

import { useEffect, useState } from 'react';
import { adventBannerDay } from '../../lib/advent-banner';
import './advent-banner.css';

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
  const status = available === 0
    ? 'La première case s’ouvre à minuit, heure de Paris.'
    : available === 24
      ? 'Les 24 cases sont ouvertes. Rattrapage jusqu’au 31 décembre.'
      : `Case du ${available}${available === 1 ? 'er' : ''} décembre disponible.`;

  return (
    <section className="advent-feature" aria-labelledby="advent-feature-title">
      <h2 id="advent-feature-title">Calendrier de l’Avent</h2>
      <p>{status}</p>
      <a href="/avent">{available === 0 ? 'Découvrir la fresque' : 'Ouvrir le calendrier'}</a>
    </section>
  );
}
