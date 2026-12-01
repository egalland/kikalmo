'use client';

import { useEffect, useState } from 'react';
import { useAccount } from './AccountProvider';
import type { PushPreferences } from '../../lib/web-push';
import useNotificationCount from '../hooks/useNotificationCount';
import {
  androidDevice, closeDeviceAlerts, hasNotificationPermission, rewardAlertsEnabled, setRewardAlertsEnabled,
} from '../notifications/device-alerts';
import './push-settings.css';

type Settings = { available: boolean; enabled: boolean; publicKey?: string; preferences?: PushPreferences; error?: string };

function pushKey(key: string) {
  const raw = key.replaceAll('-', '+').replaceAll('_', '/');
  return Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '=')), character => character.charCodeAt(0));
}

export default function PushSettings() {
  const { ready, connected, scope } = useAccount();
  useNotificationCount();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [android, setAndroid] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [rewards, setRewards] = useState(false);

  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    setSupported(supported);
    setAndroid(androidDevice());
    setStandalone(matchMedia('(display-mode: standalone)').matches);
    const updatePermission = () => {
      if (typeof Notification !== 'undefined') setPermission(Notification.permission);
    };
    updatePermission();
    setRewards(rewardAlertsEnabled(scope));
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
    document.addEventListener('visibilitychange', updatePermission);
    return () => {
      active = false;
      controller.abort();
      document.removeEventListener('visibilitychange', updatePermission);
    };
  }, [ready, connected, scope]);

  async function changeRewardAlerts(enabled: boolean) {
    if (!scope || !registration || busy) return;
    setError('');
    setStatus('');
    setBusy(true);
    try {
      if (enabled && !hasNotificationPermission()) {
        const next = await Notification.requestPermission();
        setPermission(next);
        if (next !== 'granted') throw Error('Autorise les notifications de Kikalmo dans les réglages de ton téléphone.');
      }
      setRewardAlertsEnabled(scope, enabled);
      setRewards(enabled);
      if (!enabled) await closeDeviceAlerts(registration, ['reward']);
      window.dispatchEvent(new Event('kikalmo-notifications-changed'));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Cette préférence n’a pas pu être enregistrée.');
    } finally { setBusy(false); }
  }

  async function testAlert() {
    if (!registration || busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      if (!hasNotificationPermission()) {
        const next = await Notification.requestPermission();
        setPermission(next);
        if (next !== 'granted') throw Error('Autorise les notifications de Kikalmo dans les réglages de ton téléphone.');
      }
      await registration.showNotification('Kikalmo', {
        body: 'Notification de test. Vérifie le volet des notifications et la pastille sur l’icône.',
        icon: '/app-icon-192.png',
        badge: '/favicon-32.png',
        tag: 'kikalmo-test',
        silent: true,
        data: { type: 'test' },
      });
      setStatus('Test envoyé. Regarde le volet des notifications et l’icône de Kikalmo.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'L’appareil n’a pas affiché la notification.');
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
      const saved = await response.json() as { enabled?: boolean; preferences?: PushPreferences; error?: string };
      if (!response.ok) throw Error(saved.error || 'Impossible d’enregistrer le réglage.');
      setSettings(previous => previous ? {
        ...previous,
        enabled: saved.enabled ?? previous.enabled,
        preferences: saved.preferences ?? previous.preferences,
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
        if (scope && rewardAlertsEnabled(scope)) setRewardAlertsEnabled(scope, false);
        setRewards(false);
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
        <button type="button" disabled={busy} onClick={() => void save(enabled && !subscriptionMissing ? 'disable' : 'enable')}>
          {busy ? 'Enregistrement…' : subscriptionMissing ? 'Réactiver les notifications' : enabled ? 'Désactiver les notifications' : 'Activer les notifications'}
        </button>
      )}
      {subscriptionMissing && <p>L’abonnement de ce navigateur a expiré ou a été supprimé.</p>}
      {permission === 'denied' && <p>Les notifications sont bloquées. Vérifie les autorisations du site et du téléphone.</p>}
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
      {android && registration && connected && <fieldset disabled={busy}>
        <legend>Pastille sur l’écran d’accueil</legend>
        <label className="device-setting">
          <span>Étoiles du mot du jour à l’ouverture de Kikalmo</span>
          <input type="checkbox" checked={rewards} onChange={event => void changeRewardAlerts(event.currentTarget.checked)} />
        </label>
        <button type="button" onClick={() => void testAlert()}>Envoyer une notification de test</button>
        <p>Android affiche la pastille selon les notifications présentes dans le volet et les réglages du téléphone.</p>
        {!standalone && <p>Pour vérifier la pastille, ouvre Kikalmo depuis son icône. Si la barre d’adresse s’affiche encore, essaie d’installer Kikalmo depuis le menu de Chrome.</p>}
      </fieldset>}
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
