'use client';

import {useEffect, useRef} from 'react';
import {Settings2} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import NotificationInbox from '../components/NotificationInbox';
import PushSettings from '../components/PushSettings';
import BannerSettings from '../components/BannerSettings';

function DeviceSettings() {
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const openFromMenu = () => {
      if (location.hash === '#reglages' && panel.current) panel.current.open = true;
    };
    openFromMenu();
    window.addEventListener('hashchange', openFromMenu);
    return () => window.removeEventListener('hashchange', openFromMenu);
  }, []);

  return <details ref={panel} id="reglages" className="notification-preferences">
    <summary><Settings2 size={18} aria-hidden="true"/> Réglages de cet appareil</summary>
    <PushSettings />
    <BannerSettings />
  </details>;
}

export default function Notifications() {
  return <>
    <SiteHeader/>
    <main className="notifications-page">
      <NotificationInbox><DeviceSettings/></NotificationInbox>
    </main>
  </>;
}
