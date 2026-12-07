import type {Metadata} from 'next';
import {publicMetadata} from '../../lib/seo';

export const metadata:Metadata={
 ...publicMetadata(
  'Une carte cadeau Kikalmo',
  'Ouvrez votre carte cadeau et confirmez son utilisation pour recevoir vos récompenses dans Kikalmo.',
  '/cadeau',
  'gift',
 ),
 robots:{index:false,follow:true},
};

export default function Layout({children}:{children:React.ReactNode}) {
 return children;
}
