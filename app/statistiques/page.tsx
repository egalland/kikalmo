import {redirect} from 'next/navigation';
import {activityMode,profileLink} from '../../lib/profile-views';

type Params={vue?:string;mode?:string};
export default async function Activity({searchParams}:{searchParams:Promise<Params>}){
 const {vue,mode}=await searchParams;
 redirect(profileLink(vue==='parties'?'parties':'statistiques',activityMode(mode)));
}
