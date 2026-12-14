import {redirect} from 'next/navigation';
import {activityMode,profileLink} from '../../lib/profile-views';

export default async function HistoryRedirect({searchParams}:{searchParams:Promise<{mode?:string}>}){
 const {mode}=await searchParams;
 redirect(profileLink('parties',activityMode(mode)));
}
