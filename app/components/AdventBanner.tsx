'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import useBannerPreference from '../hooks/useBannerPreference';
import { adventCountdown } from '../../lib/advent-countdown';
import './advent-banner.css';

export default function AdventBanner() {
  const [visible, setVisible] = useBannerPreference('advent');
  const [countdown, setCountdown] = useState<ReturnType<typeof adventCountdown>>(null);

  useEffect(() => {
    if (!visible) return;
    const update = () => setCountdown(previous => {
      const current = adventCountdown(Date.now());
      return previous?.available === current?.available && previous?.seconds === current?.seconds
        ? previous
        : current;
    });
    update();
    const timer = window.setInterval(update, 500);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [visible]);

  if (!visible || !countdown) return null;

  const { available, seconds } = countdown;
  const status = available === 0
    ? 'La première case s’ouvre à minuit, heure de Paris.'
    : available === 24
      ? 'Les 24 cases sont ouvertes. Rattrapage jusqu’au 31 décembre.'
      : `Case du ${available}${available === 1 ? 'er' : ''} décembre disponible.`;
  const remaining = seconds === null ? [] : [
    { label: 'h', value: Math.floor(seconds / 3_600) },
    { label: 'min', value: Math.floor(seconds / 60) % 60 },
    { label: 's', value: seconds % 60 },
  ];

  return (
    <section className="advent-feature" aria-labelledby="advent-feature-title">
      <button type="button" className="advent-feature-close" aria-label="Masquer le bandeau du calendrier" onClick={() => setVisible(false)}>
        <X size={19} aria-hidden="true" />
      </button>
      <div className="advent-feature-copy">
        <h2 id="advent-feature-title">Calendrier de l’Avent</h2>
        <p>{status}</p>
        <a href="/avent">{available === 0 ? 'Découvrir la fresque' : 'Ouvrir le calendrier'}</a>
      </div>
      {seconds !== null && (
        <div className="advent-feature-countdown">
          <span id="advent-countdown-label">{available === 0 ? 'Ouverture dans' : 'Prochaine case dans'}</span>
          <div role="timer" aria-labelledby="advent-countdown-label" aria-live="off">
            {remaining.map(({ label, value }) => (
              <span key={label}><b>{String(value).padStart(2, '0')}</b><small>{label}</small></span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
