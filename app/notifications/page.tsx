import SiteHeader from '../components/SiteHeader';
import NotificationInbox from '../components/NotificationInbox';
import PushSettings from '../components/PushSettings';
import BannerSettings from '../components/BannerSettings';

export default function Notifications() {
  return <main className="notifications-page">
    <SiteHeader menu={{current:'notifications'}}/>
    <NotificationInbox />
    <PushSettings />
    <BannerSettings />
  </main>;
}
