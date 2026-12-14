'use client';

import { useEffect, useState } from 'react';
import { useAccount } from './AccountProvider';
import type { PushPreferences } from '../../lib/web-push';
import {
  androidDevice, closeDeviceAlerts, notificationWorkerScript, setRewardAlertsEnabled,
} from '../notifications/device-alerts';
import './push-settings.css';

type Settings = { available: boolean; enabled: boolean; publicKey?: string; preferences?: PushPreferences; rewardPush?: boolean | null; error?: string };

function pushKey(key: string) {
  const raw = key.replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '=')), character => character.charCodeAt(0));
}

export default function PushSettings() {
  const { ready, connected, scope } = useAccount();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [workerReady, setWorkerReady] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [android, setAndroid] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setSupported(supported);
    setAndroid(androidDevice());
    setStandalone(matchMedia('(display-mode: standalone)').matches);
    const updatePermission = () => {
      if (typeof Notification !== 'undefined') setPermission(Notification.permission);
    };
    updatePermission();
    setSettings(null);
    setRegistration(null);
    setWorkerReady(false);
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
        await navigator.serviceWorker.register(notificationWorkerScript);
        const worker = await navigator.serviceWorker.ready;
        const current = await worker.pushManager.getSubscription();
        if (!active) return;
        setRegistration(worker);
        setWorkerReady(worker.active?.scriptURL.endsWith(notificationWorkerScript) === true);
        setSubscription(current);
      } catch {
        if (active) setError('Réglages indisponibles.');
      }
    }
    const refreshSettings = () => { void load(); };
    void load();
    window.addEventListener('kikalmo-reward-preference-migrated', refreshSettings);
    navigator.serviceWorker?.addEventListener('controllerchange', refreshSettings);
    document.addEventListener('visibilitychange', updatePermission);
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener('kikalmo-reward-preference-migrated', refreshSettings);
      navigator.serviceWorker?.removeEventListener('controllerchange', refreshSettings);
      document.removeEventListener('visibilitychange', updatePermission);
    };
  }, [ready, connected, scope]);

  async function requestDevice(action: 'reward' | 'test', enabled?: boolean) {
    if (!scope || !registration || busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const response = await fetch('/api/push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({action, scope, enabled}), signal: AbortSignal.timeout(10000),
      });
      const result = await response.json() as {rewardPush?: boolean; error?: string};
      if (!response.ok) throw Error(result.error || 'Le réglage a échoué.');
      if (action === 'test') {
        setStatus('Test envoyé. Vérifie tes notifications.');
      } else {
        setSettings(previous => previous ? {...previous, rewardPush: result.rewardPush} : previous);
        setRewardAlertsEnabled(scope, false);
        if (!enabled) await closeDeviceAlerts(registration, ['reward']);
        setStatus(enabled ? 'Alertes des étoiles activées.' : 'Alertes des étoiles désactivées.');
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Impossible de joindre le service de notifications.');
    } finally { setBusy(false); }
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
      const saved = await response.json() as { enabled?: boolean; preferences?: PushPreferences; rewardPush?: boolean; error?: string };
      if (!response.ok) throw Error(saved.error || 'Impossible d’enregistrer le réglage.');
      setSettings(previous => previous ? {
        ...previous,
        enabled: saved.enabled ?? previous.enabled,
        preferences: saved.preferences ?? previous.preferences,
        rewardPush: saved.rewardPush ?? previous.rewardPush,
      } : previous);
      if (action === 'preferences' && saved.preferences) {
        const disabled = (['message', 'friend'] as const).filter(type => !saved.preferences?.[type]);
        if (registration) await closeDeviceAlerts(registration, [...disabled]);
        setStatus('Préférences enregistrées.');
        return;
      }
      setSubscription(current);
      if (action === 'disable') {
        if (registration) await closeDeviceAlerts(registration, ['friend', 'message', 'reward', 'test']);
        if (scope) setRewardAlertsEnabled(scope, false);
        try { await current?.unsubscribe(); setSubscription(null); } catch {}
      }
      setStatus(saved.enabled ? 'Notifications activées sur cet appareil.' : 'Notifications désactivées sur cet appareil.');
    } catch (failure) {
      await newlyCreated?.unsubscribe().catch(() => {});
      setError(action === 'enable' && Notification.permission === 'denied'
        ? 'Autorise les notifications de Kikalmo dans les réglages du navigateur ou de l’appareil.'
        : failure instanceof DOMException ? 'L’appareil n’a pas autorisé les notifications.' : (failure as Error).message);
    } finally {
      if (typeof Notification !== 'undefined') setPermission(Notification.permission);
      setBusy(false);
    }
  }

  const enabled = settings?.enabled === true;
  const preferences = settings?.preferences;
  const subscriptionMissing = enabled && !!registration && !subscription;
  const options = [
    ['message', 'Messages privés'],
    ['friend', 'Demandes d’amis'],
    ['quiet', 'Sans son ni vibration, si possible'],
  ] as const;
  return (
    <section className="push-settings" aria-labelledby="push-settings-title">
      <h2 id="push-settings-title">Alertes</h2>
      {supported === false && <p>Navigateur incompatible. Sur iPhone, ouvre Kikalmo depuis l’écran d’accueil.</p>}
      {supported && ready && !connected && <a href="/compte">Se connecter pour activer les alertes</a>}
      {supported && ready && connected && settings?.available === false && <p>Alertes momentanément indisponibles.</p>}
      {(registration || enabled) && settings?.publicKey && (
        <button type="button" disabled={busy || ((!enabled || subscriptionMissing) && !workerReady)} onClick={() => void save(enabled && !subscriptionMissing ? 'disable' : 'enable')}>
          {busy ? 'Enregistrement…' : subscriptionMissing ? 'Réactiver les notifications' : enabled ? 'Désactiver les notifications' : 'Activer les notifications'}
        </button>
      )}
      {subscriptionMissing && <p>Abonnement expiré ou supprimé.</p>}
      {permission === 'denied' && <p>Alertes bloquées. Vérifie les autorisations du navigateur et de l’appareil.</p>}
      {preferences && (
        <fieldset disabled={busy}>
          <legend>Préférences</legend>
          {options.map(([key, label]) => (
            <label className="device-setting" key={key}>
              <span>{label}</span>
              <input type="checkbox" checked={preferences[key]}
                onChange={event => void save('preferences', { ...preferences, [key]: event.currentTarget.checked })} />
            </label>
          ))}
        </fieldset>
      )}
      {registration && enabled && !subscriptionMissing && connected && <fieldset disabled={busy || !workerReady}>
        <legend>Mot du jour</legend>
        <label className="device-setting">
          <span>Étoiles gagnées</span>
          <input type="checkbox" checked={settings.rewardPush === true}
            onChange={event => void requestDevice('reward', event.currentTarget.checked)} />
        </label>
        <button type="button" onClick={() => void requestDevice('test')}>Tester les notifications</button>
        {android && <details>
          <summary>Pastille sur Android</summary>
          <p>La pastille dépend des alertes présentes dans le volet et des réglages du téléphone.</p>
          {!standalone && <p>Ouvre Kikalmo depuis son icône. Au besoin, installe le jeu via le menu de Chrome.</p>}
        </details>}
      </fieldset>}
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
