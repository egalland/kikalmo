import SiteHeader from '../components/SiteHeader';
import NotificationInbox from '../components/NotificationInbox';
import PushSettings from '../components/PushSettings';
import BannerSettings from '../components/BannerSettings';

export default function Notifications() {
  return <>
  <SiteHeader menu={{current:'notifications'}}/>
  <main className="page-frame notifications-page">
    <NotificationInbox />
    <PushSettings />
    <BannerSettings />
  </main>
  </>;
}
