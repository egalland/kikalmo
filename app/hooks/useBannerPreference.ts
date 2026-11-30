'use client';

import { useCallback, useSyncExternalStore } from 'react';

const changed = 'kikalmo-banner-preference';
const keys = { install: 'kikalmo-install-dismissed', advent: 'kikalmo-advent-dismissed' } as const;
const memory = new Map<string, boolean>();

function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener(changed, update);
  };
}

export default function useBannerPreference(banner: keyof typeof keys) {
  const key = keys[banner];
  const snapshot = useCallback(() => {
    try { return localStorage.getItem(key) !== '1'; }
    catch { return memory.get(key) ?? true; }
  }, [key]);
  const visible = useSyncExternalStore(subscribe, snapshot, () => true);
  const setVisible = useCallback((value: boolean) => {
    try {
      if (value) localStorage.removeItem(key);
      else localStorage.setItem(key, '1');
    } catch { memory.set(key, value); }
    window.dispatchEvent(new Event(changed));
  }, [key]);
  return [visible, setVisible] as const;
}
