import {GameHome} from './GameHome';
import {publicMetadata, SITE_TITLE, SITE_DESCRIPTION} from '../lib/seo';

export const metadata=publicMetadata(SITE_TITLE,SITE_DESCRIPTION);

export default function Home(){
 return <GameHome/>;
}
