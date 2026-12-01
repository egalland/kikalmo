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

export const androidDevice = () => /Android/i.test(navigator.userAgent);
const rewardPreferenceKey = 'kikalmo-device-rewards';
const rewardTag = 'kikalmo-reward';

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
    const latestReward = summary.latestReward;
    const showRewards = scope && rewardAlertsEnabled(scope) && summary.rewards > 0 && latestReward;
    if (!showRewards || !summary.friends) {
      const tags: string[] = [];
      if (!showRewards) tags.push('reward');
      if (!summary.friends) tags.push('friend');
      await closeDeviceAlerts(registration, tags);
    }
    if (!scope || !showRewards || !latestReward || !active()) return;

    const key = 'kikalmo-device-reward-shown:' + scope;
    const lastShown = localStorage.getItem(key) || '';
    const [current] = await registration.getNotifications({ tag: rewardTag });
    const latest = latestReward;
    if (!active() || !rewardAlertsEnabled(scope)) return;
    if (latest <= lastShown && (!current ||
        (current.data?.scope === scope && current.data?.count === summary.rewards && current.data?.day === latest))) return;

    await registration.showNotification('Kikalmo', {
      body: summary.rewards === 1 ? 'Des étoiles du mot du jour ont été créditées.'
        : summary.rewards + ' récompenses du mot du jour à retrouver dans tes notifications.',
      icon: '/app-icon-192.png',
      badge: '/favicon-32.png',
      tag: rewardTag,
      silent: true,
      data: { type: 'reward', scope, count: summary.rewards, day: latest },
    });
    if (latest > lastShown) localStorage.setItem(key, latest);
  });
  return pendingSync.catch(() => {});
}
