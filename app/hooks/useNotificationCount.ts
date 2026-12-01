'use client';

import {useEffect, useState} from 'react';
import {useAccount} from '../components/AccountProvider';
import {androidDevice, hasNotificationPermission, updateDeviceAlerts, type DeviceSummary} from '../notifications/device-alerts';

export default function useNotificationCount() {
 const {ready, connected, scope, error} = useAccount();
 const view = ready && !error ? (connected ? scope : 'guest') : undefined;
 const [snapshot, setSnapshot] = useState<{view: string; count: number} | null>(null);

 useEffect(() => {
  if (!view) return;
  const deviceScope = connected ? scope : undefined;
  const requestedView = view;
  let active = true;
  let request: AbortController | undefined;
  let pending = false;
  let queued = false;

  async function refresh() {
   if (!active || document.hidden) return;
   if (pending) {
    queued = true;
    return;
   }
   pending = true;
   request = new AbortController();
   const timer = window.setTimeout(() => request?.abort(), 12000);
   try {
    const deviceQuery = androidDevice() && hasNotificationPermission() ? '&device=1' : '';
    const result = await fetch('/api/notifications?summary=1' + deviceQuery, {
     cache: 'no-store', signal: request.signal,
    });
    if (!result.ok) return;
    const summary = await result.json() as DeviceSummary;
    const {unreadCount} = summary;
    if (active && Number.isSafeInteger(unreadCount) && unreadCount >= 0) {
     setSnapshot({view: requestedView, count: unreadCount});
     void updateDeviceAlerts(deviceScope, summary, () => active);
    }
   } catch {
    // A temporary outage should not change the last confirmed count.
   } finally {
    window.clearTimeout(timer);
    pending = false;
    if (queued) { queued = false; void refresh(); }
   }
  }
  void refresh();
  const timer = window.setInterval(refresh, 90000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('kikalmo-notifications-changed', refresh);
  navigator.serviceWorker?.addEventListener('controllerchange', refresh);
  return () => {
   active = false;
   request?.abort();
   window.clearInterval(timer);
   document.removeEventListener('visibilitychange', refresh);
   window.removeEventListener('kikalmo-notifications-changed', refresh);
   navigator.serviceWorker?.removeEventListener('controllerchange', refresh);
  };
 }, [view, connected, scope]);
 return snapshot && snapshot.view === view ? snapshot.count : 0;
}
