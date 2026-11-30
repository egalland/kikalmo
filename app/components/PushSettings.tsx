'use client';

import { useEffect, useState } from 'react';
import { useAccount } from './AccountProvider';
import type { PushPreferences } from '../../lib/web-push';
import './push-settings.css';

type Settings = { available: boolean; enabled: boolean; publicKey?: string; preferences?: PushPreferences; error?: string };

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
    if (!ready || !connected) return;
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/push', { cache: 'no-store', signal: controller.signal });
        const data = await response.json() as Settings;
        if (!response.ok) throw Error(data.error || 'Réglages indisponibles.');
        if (!active) return;
        setSettings(data);
        if (!data.available || !supported) return;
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

  async function clearAlerts(types: ('friend' | 'message')[]) {
    if (!registration) return;
    await Promise.allSettled(types.map(async type => {
      const alerts = await registration.getNotifications({ tag: 'kikalmo-' + type });
      alerts.forEach(alert => alert.close());
    }));
  }

  async function save(action: 'enable' | 'disable' | 'preferences', preferences?: PushPreferences) {
    if (busy || !settings?.publicKey || (action === 'enable' && !registration)) return;
    setBusy(true);
    setError('');
    setStatus('');
    let newlyCreated: PushSubscription | null = null;
    try {
      let current = subscription;
      if (action === 'enable' && registration && !current) {
        current = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: pushKey(settings.publicKey),
        });
        newlyCreated = current;
      }
      const response = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, scope, preferences, ...(action === 'enable' && current ? { subscription: current.toJSON() } : {}) }),
        signal: AbortSignal.timeout(10000),
      });
      const saved = await response.json() as { enabled?: boolean; preferences?: PushPreferences; error?: string };
      if (!response.ok) throw Error(saved.error || 'Impossible d’enregistrer le réglage.');
      setSettings(previous => previous ? {
        ...previous,
        enabled: saved.enabled ?? previous.enabled,
        preferences: saved.preferences ?? previous.preferences,
      } : previous);
      if (action === 'preferences' && saved.preferences) {
        const disabled = (['message', 'friend'] as const).filter(type => !saved.preferences?.[type]);
        await clearAlerts([...disabled]);
        setStatus('Préférences enregistrées.');
        return;
      }
      setSubscription(current);
      if (action === 'disable') {
        await clearAlerts(['friend', 'message']);
        try { await current?.unsubscribe(); setSubscription(null); } catch {}
      }
      setStatus(saved.enabled ? 'Notifications activées sur cet appareil.' : 'Notifications désactivées sur cet appareil.');
    } catch (failure) {
      await newlyCreated?.unsubscribe().catch(() => {});
      setError(action === 'enable' && Notification.permission === 'denied'
        ? 'Autorise les notifications de Kikalmo dans les réglages du navigateur ou de l’appareil.'
        : failure instanceof DOMException ? 'L’appareil n’a pas autorisé les notifications.' : (failure as Error).message);
    } finally { setBusy(false); }
  }

  const enabled = settings?.enabled === true;
  const preferences = settings?.preferences;
  const options = [
    ['message', 'Messages privés'],
    ['friend', 'Demandes d’amis'],
    ['quiet', 'Recevoir sans son ni vibration, si disponible'],
  ] as const;
  return (
    <section className="push-settings" aria-labelledby="push-settings-title">
      <h2 id="push-settings-title">Notifications sur cet appareil</h2>
      <p>Reçois les nouveaux messages privés et demandes d’amis, même quand Kikalmo est fermé.</p>
      {supported === false && <p>Sur iPhone, ouvre Kikalmo depuis son icône sur l’écran d’accueil. Les notifications nécessitent un navigateur compatible.</p>}
      {supported && ready && !connected && <a href="/compte">Connecter mon compte Kikalmo</a>}
      {supported && ready && connected && settings?.available === false && <p>Les notifications sont momentanément indisponibles.</p>}
      {(registration || enabled) && settings?.publicKey && (
        <button type="button" disabled={busy} onClick={() => void save(enabled ? 'disable' : 'enable')}>
          {busy ? 'Enregistrement…' : enabled ? 'Désactiver les notifications' : 'Activer les notifications'}
        </button>
      )}
      {preferences && (
        <fieldset disabled={busy}>
          <legend>Alertes à recevoir</legend>
          {options.map(([key, label]) => (
            <label className="device-setting" key={key}>
              <span>{label}</span>
              <input type="checkbox" checked={preferences[key]}
                onChange={event => void save('preferences', { ...preferences, [key]: event.currentTarget.checked })} />
            </label>
          ))}
        </fieldset>
      )}
      <p>L’affichage des alertes en haut de l’écran ou sur l’écran verrouillé se règle dans les paramètres du téléphone.</p>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
