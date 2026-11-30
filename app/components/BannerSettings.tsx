'use client';

import useBannerPreference from '../hooks/useBannerPreference';
import './push-settings.css';

export default function BannerSettings() {
  const [install, setInstall] = useBannerPreference('install');
  const [advent, setAdvent] = useBannerPreference('advent');

  return (
    <section className="push-settings" aria-labelledby="banner-settings-title">
      <h2 id="banner-settings-title">Bandeaux de l’accueil</h2>
      <label className="device-setting">
        <span>Installation de Kikalmo sur mobile</span>
        <input type="checkbox" checked={install} onChange={event => setInstall(event.currentTarget.checked)} />
      </label>
      <label className="device-setting">
        <span>Calendrier de l’Avent</span>
        <input type="checkbox" checked={advent} onChange={event => setAdvent(event.currentTarget.checked)} />
      </label>
      <a href="/avent">Ouvrir le calendrier</a>
    </section>
  );
}
