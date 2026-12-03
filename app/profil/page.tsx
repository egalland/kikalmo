import type {Metadata} from 'next';
import Link from 'next/link';
import AnimatedLogo from '../components/AnimatedLogo';
import MobileMenu from '../components/MobileMenu';
import PlayerShowcase from '../components/PlayerShowcase';

export const metadata:Metadata={title:'Profil joueur · Kikalmo',robots:{index:false,follow:true}};
type ProfileParams={id?:string;ami?:string;salon?:string;joueur?:string};

export default async function ProfilePage({searchParams}:{searchParams:Promise<ProfileParams>}){
 const params=await searchParams;
 const query=new URLSearchParams();
 for(const key of ['id','ami','salon','joueur'] as const) if(typeof params[key]==='string') query.set(key,params[key]);
 return <div className="showcase-page">
  <header className="showcase-header"><Link href="/" aria-label="Retour à Kikalmo"><AnimatedLogo/></Link><nav aria-label="Kikalmo"><Link href="/">Les salons</Link><MobileMenu>{null}</MobileMenu></nav></header>
  <main><PlayerShowcase query={query.size?'?'+query.toString():''}/></main>
 </div>;
}
