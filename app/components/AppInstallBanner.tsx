'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import useBannerPreference from '../hooks/useBannerPreference';
import { notificationWorkerScript } from '../notifications/device-alerts';
import './app-install.css';

type InstallPrompt = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
type InstallNavigator = Navigator & {
  standalone?: boolean;
  getInstalledRelatedApps?: () => Promise<{ platform: string }[]>;
};
const installedKey = 'kikalmo-installed';

export default function AppInstallBanner() {
  const [visible, setVisible] = useBannerPreference('install');
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [canShow, setCanShow] = useState(false);
  const [manual, setManual] = useState<'ios' | 'android' | null>(null);
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    const mode = matchMedia('(display-mode: standalone)');
    const mobile = matchMedia('(max-width: 720px) and (pointer: coarse)');
    const nav = navigator as InstallNavigator;
    const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    const android = /Android/.test(nav.userAgent);
    let knownInstalled = false;
    let active = true;

    const readFlag = (key: string) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
    const update = () => {
      const standalone = mode.matches || nav.standalone;
      if (standalone) try { localStorage.setItem(installedKey, '1'); } catch {}
      const installed = standalone || knownInstalled || readFlag(installedKey);
      setCanShow((mobile.matches || ios || android) && !installed);
    };
    const capturePrompt = (event: Event) => {
      if (!mobile.matches && !ios && !android) return;
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      update();
    };
    const onInstalled = () => {
      knownInstalled = true;
      try { localStorage.setItem(installedKey, '1'); } catch {}
      setPrompt(null);
      update();
    };

    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('storage', update);
    mode.addEventListener('change', update);
    mobile.addEventListener('change', update);
    if ('serviceWorker' in nav) void nav.serviceWorker.register(notificationWorkerScript).catch(() => {});
    update();
    if (ios) setManual('ios');
    if (nav.getInstalledRelatedApps) {
      void nav.getInstalledRelatedApps().then(apps => {
        if (!active) return;
        knownInstalled ||= apps.some(app => app.platform === 'webapp');
        if (!knownInstalled && android) setManual('android');
        update();
      }).catch(() => {});
    }
    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', capturePrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('storage', update);
      mode.removeEventListener('change', update);
      mobile.removeEventListener('change', update);
    };
  }, []);

  if (!visible || !canShow || (!prompt && !manual && !instructions)) return null;

  async function install() {
    if (!prompt) { setInstructions(value => !value); return; }
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === 'accepted') {
        try { localStorage.setItem(installedKey, '1'); } catch {}
        setCanShow(false);
      } else if (manual) setInstructions(true);
    } catch { setInstructions(true); }
    finally { setPrompt(null); }
  }

  return (
    <aside className="app-install-banner" aria-label="Installer Kikalmo">
      <img src="/app-icon-192.png" width="40" height="40" alt="" />
      <div>
        <strong>Kikalmo sur ton écran d’accueil</strong>
      </div>
      <button type="button" className="app-install-action" onClick={()=>void install()}
        aria-expanded={!prompt ? instructions : undefined} aria-controls={instructions ? "kikalmo-install-help" : undefined}>
        <Download size={16} aria-hidden="true"/> Installer
      </button>
      <button type="button" className="app-install-close" onClick={() => setVisible(false)} aria-label="Fermer le bandeau d’installation">
        <X size={19} aria-hidden="true"/>
      </button>
      {instructions && <p id="kikalmo-install-help" role="status">
        {manual === 'ios' ? 'Dans Safari, touche « Partager », puis « Sur l’écran d’accueil ».'
          : 'Dans le menu du navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».'}
      </p>}
    </aside>
  );
}
