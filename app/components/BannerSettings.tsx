'use client';

import useBannerPreference from '../hooks/useBannerPreference';
import './push-settings.css';

export default function BannerSettings() {
  const [install, setInstall] = useBannerPreference('install');

  return (
    <section className="push-settings" aria-labelledby="banner-settings-title">
      <h2 id="banner-settings-title">Accueil</h2>
      <label className="device-setting">
        <span>Afficher la suggestion d’installation sur mobile</span>
        <input type="checkbox" checked={install} onChange={event => setInstall(event.currentTarget.checked)} />
      </label>
    </section>
  );
}
