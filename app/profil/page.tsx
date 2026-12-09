import type {Metadata} from 'next';
import SiteHeader from '../components/SiteHeader';
import PlayerShowcase from '../components/PlayerShowcase';

export const metadata:Metadata={title:'Profil joueur · Kikalmo',robots:{index:false,follow:true}};
type ProfileParams={id?:string;ami?:string;salon?:string;joueur?:string};

export default async function ProfilePage({searchParams}:{searchParams:Promise<ProfileParams>}){
 const params=await searchParams;
 const query=new URLSearchParams();
 for(const key of ['id','ami','salon','joueur'] as const) if(typeof params[key]==='string') query.set(key,params[key]);
 return <div className="showcase-page">
  <SiteHeader menu={{current:query.size?undefined:'profile'}}/>
  <main className="page-frame"><PlayerShowcase query={query.size?'?'+query.toString():''}/></main>
 </div>;
}
