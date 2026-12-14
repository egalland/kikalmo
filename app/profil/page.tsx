import type {Metadata} from 'next';
import {activityMode,profileView} from '../../lib/profile-views';
import SiteHeader from '../components/SiteHeader';
import PlayerShowcase from '../components/PlayerShowcase';

export const metadata:Metadata={title:'Profil · Kikalmo',robots:{index:false,follow:true}};
type ProfileParams=Partial<Record<'id'|'ami'|'salon'|'joueur'|'vue'|'mode',string|string[]>>;

export default async function ProfilePage({searchParams}:{searchParams:Promise<ProfileParams>}){
 const params=await searchParams;
 const query=new URLSearchParams();
 for(const key of ['id','ami','salon','joueur'] as const){
  const value=params[key];
  if(value!==undefined)query.set(key,typeof value==='string'?value:'');
 }
 const mode=activityMode(params.mode);
 return <div className="showcase-page">
  <SiteHeader ownProfile={!query.size} quiz={mode==='quiz'}/>
  <main><PlayerShowcase key={query.toString()} query={query.size?'?'+query.toString():''}
    initialView={profileView(params.vue,!query.size)} initialMode={mode}/></main>
 </div>;
}
