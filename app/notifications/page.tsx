import Link from 'next/link';
import NotificationInbox from '../components/NotificationInbox';
import PushSettings from '../components/PushSettings';
import BannerSettings from '../components/BannerSettings';

export default function Notifications() {
  return <main className="notifications-page">
    <Link href="/" className="notifications-back">Retour aux salons</Link>
    <PushSettings />
    <BannerSettings />
    <NotificationInbox />
  </main>;
}
