import Link from 'next/link';
import NotificationInbox from '../components/NotificationInbox';

export default function Notifications() {
  return <main className="notifications-page">
    <Link href="/" className="notifications-back">Retour aux salons</Link>
    <NotificationInbox />
  </main>;
}
