import {ColorModeProvider} from './components/ColorMode';
import {colorModeBoot} from '../lib/color-mode';
import SeasonTheme from './components/SeasonTheme';
import AccountProvider from './components/AccountProvider';
import './account.css';
import type { Metadata } from 'next';
import { SITE_ORIGIN } from '../lib/seo';
import './seo.css';
import './globals.css';
import './privacy.css';
import PrivacyControls from './components/PrivacyControls';
import './puppet.css';
import './shop.css';
import './answer-reveal.css';
import './emotes.css';
import './mobile-play.css';
import './mobile-keyboard.css';
import './mobile-answer.css';
import './mobile-navigation.css';
import './textile.css';
import './friends.css';
import './social-chat.css';
import './lobby-refresh.css';
import './game-ui.css';
import './avatar-catalog.css';
import './room-layout.css';
import './play-polish.css';
import './lobby-wide.css';
import './mobile-header.css';
import './mobile-room-input.css';
import './mobile-results.css';
import './personal-recap.css';
import './mobile-room-players.css';
import './reports.css';
import './quiz.css';
import './christmas.css';
import './christmas-logo.css';
import './lobby-home.css';
import './player-showcase.css';
import './fitting-room.css';
import './navigation.css';
import './dark.css';
import './dark-play.css';
import './dark-collection.css';
import './dark-social.css';
import './player-actions.css';
import './textile-finish.css';
export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Kikalmo' },
  robots: { index: true, follow: true, googleBot: { 'max-image-preview': 'large' } },
  icons: { icon: [{ url: '/favicon.svg?v=5', type: 'image/svg+xml' }, { url: '/favicon-32.png?v=5', type: 'image/png', sizes: '32x32' }], shortcut: '/favicon.ico?v=5', apple: { url: '/apple-touch-icon.png?v=5', sizes: '180x180', type: 'image/png' } }
};
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="fr" suppressHydrationWarning>
  <head>
   <script dangerouslySetInnerHTML={{__html:colorModeBoot}}/>
   <link rel="preconnect" href="https://fonts.googleapis.com"/>
   <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
   <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;650;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"/>
  </head>
  <body className="textile-ui">
   <ColorModeProvider><SeasonTheme><AccountProvider>
    <PrivacyControls>{children}</PrivacyControls>
   </AccountProvider></SeasonTheme></ColorModeProvider>
  </body>
 </html>;
}
