type BadgeNavigator = Navigator & {
  setAppBadge?: (count: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export type DeviceSummary = {
  unreadCount: number;
  rewards: number;
  latestReward: string | null;
  friends: number;
};

export const notificationWorkerScript = '/sw.js?v=reward-push';
export const androidDevice = () => /Android/i.test(navigator.userAgent);
const rewardPreferenceKey = 'kikalmo-device-rewards';

export function rewardAlertsEnabled(scope?: string) {
  try { return !!scope && localStorage.getItem(rewardPreferenceKey) === scope; }
  catch { return false; }
}

export function setRewardAlertsEnabled(scope: string, enabled: boolean) {
  if (enabled) localStorage.setItem(rewardPreferenceKey, scope);
  else if (rewardAlertsEnabled(scope)) localStorage.removeItem(rewardPreferenceKey);
}

export const hasNotificationPermission = () =>
  typeof Notification !== 'undefined' && Notification.permission === 'granted';

export async function deviceNotificationWorker() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  return registration?.active ? registration : undefined;
}

export async function closeDeviceAlerts(registration: ServiceWorkerRegistration, tags: string[]) {
  await Promise.allSettled(tags.map(async tag => {
    const alerts = await registration.getNotifications({ tag: 'kikalmo-' + tag });
    alerts.forEach(alert => alert.close());
  }));
}

let pendingSync = Promise.resolve();

export function updateDeviceAlerts(scope: string | undefined, summary: DeviceSummary | null, active: () => boolean) {
  // Multiple pages or polling refreshes can request the same update in quick succession.
  pendingSync = pendingSync.catch(() => {}).then(async () => {
    if (!active()) return;
    const nav: BadgeNavigator = navigator;
    const unread = summary?.unreadCount ?? 0;
    if (unread > 0) await nav.setAppBadge?.(unread).catch(() => {});
    else await nav.clearAppBadge?.().catch(() => {});
    if (!androidDevice() || !hasNotificationPermission() || !summary ||
        !Number.isSafeInteger(summary.rewards) || !Number.isSafeInteger(summary.friends)) return;

    const registration = await deviceNotificationWorker();
    if (!registration || !active()) return;
    const tags: string[] = [];
    if (summary.rewards === 0) tags.push('reward');
    if (summary.friends === 0) tags.push('friend');
    await closeDeviceAlerts(registration, tags);

    if (!scope || !rewardAlertsEnabled(scope) || !active() ||
        !registration.active?.scriptURL.endsWith(notificationWorkerScript)) return;
    // Upgrade an existing local opt-in only after this device has a server subscription.
    const response = await fetch('/api/push', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'legacyReward', enabled: true, scope }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      setRewardAlertsEnabled(scope, false);
      window.dispatchEvent(new Event('kikalmo-reward-preference-migrated'));
    }
  });
  return pendingSync.catch(() => {});
}
