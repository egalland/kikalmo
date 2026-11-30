'use client';

import { useEffect, useState } from 'react';
import { useAccount } from './AccountProvider';
import './push-settings.css';

type Settings = { available: boolean; enabled: boolean; publicKey?: string; error?: string };

function pushKey(key: string) {
  const raw = key.replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '=')), character => character.charCodeAt(0));
}

export default function PushSettings() {
  const { ready, connected, scope } = useAccount();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setSupported(supported);
    setSettings(null);
    setRegistration(null);
    setSubscription(null);
    setError('');
    setStatus('');
    if (!supported || !ready || !connected) return;
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/push', { cache: 'no-store', signal: controller.signal });
        const data = await response.json() as Settings;
        if (!response.ok) throw Error(data.error || 'Réglages indisponibles.');
        if (!active) return;
        setSettings(data);
        if (!data.available) return;
        await navigator.serviceWorker.register('/sw.js');
        const worker = await navigator.serviceWorker.ready;
        const current = await worker.pushManager.getSubscription();
        if (!active) return;
        setRegistration(worker);
        setSubscription(current);
      } catch {
        if (active) setError('Impossible de charger les réglages de notifications.');
      }
    }
    void load();
    return () => { active = false; controller.abort(); };
  }, [ready, connected, scope]);

  async function save(action: 'enable' | 'disable') {
    if (busy || !registration || !settings?.publicKey) return;
    setBusy(true);
    setError('');
    setStatus('');
    let newlyCreated: PushSubscription | null = null;
    try {
      let current = subscription;
      if (action === 'enable' && !current) {
        current = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: pushKey(settings.publicKey),
        });
        newlyCreated = current;
      }
      const response = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, scope, ...(action === 'enable' && current ? { subscription: current.toJSON() } : {}) }),
        signal: AbortSignal.timeout(10000),
      });
      const saved = await response.json() as { enabled: boolean; error?: string };
      if (!response.ok) throw Error(saved.error || 'Impossible d’enregistrer le réglage.');
      setSettings({ ...settings, enabled: saved.enabled });
      setSubscription(current);
      if (action === 'disable') {
        try { await current?.unsubscribe(); setSubscription(null); } catch {}
      }
      setStatus(saved.enabled ? 'Notifications activées sur cet appareil.' : 'Notifications désactivées sur cet appareil.');
    } catch (failure) {
      await newlyCreated?.unsubscribe().catch(() => {});
      setError(Notification.permission === 'denied'
        ? 'Autorise les notifications de Kikalmo dans les réglages du navigateur ou de l’appareil.'
        : failure instanceof DOMException ? 'L’appareil n’a pas autorisé les notifications.' : (failure as Error).message);
    } finally { setBusy(false); }
  }

  const enabled = settings?.enabled === true && subscription !== null;
  return (
    <section className="push-settings" aria-labelledby="push-settings-title">
      <h2 id="push-settings-title">Notifications sur cet appareil</h2>
      <p>Reçois les nouveaux messages privés et demandes d’amis, même quand Kikalmo est fermé.</p>
      {supported === false && <p>Sur iPhone, ouvre Kikalmo depuis son icône sur l’écran d’accueil. Les notifications nécessitent un navigateur compatible.</p>}
      {supported && ready && !connected && <a href="/compte">Connecter mon compte Kikalmo</a>}
      {supported && ready && connected && settings?.available === false && <p>Les notifications sont momentanément indisponibles.</p>}
      {registration && settings?.publicKey && (
        <button type="button" disabled={busy} onClick={() => void save(enabled ? 'disable' : 'enable')}>
          {busy ? 'Enregistrement…' : enabled ? 'Désactiver les notifications' : 'Activer les notifications'}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
