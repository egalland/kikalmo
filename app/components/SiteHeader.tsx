'use client';
import type {ReactNode} from 'react';
import {LayoutGrid,ShoppingBag,UserRound} from 'lucide-react';
import {useAccount} from './AccountProvider';
import AnimatedLogo from './AnimatedLogo';
import Avatar from './Avatar';
import MobileMenu from './MobileMenu';

type HeaderProps={
 actions?:ReactNode;
 menu?:ReactNode;
 home?:boolean;
 ownProfile?:boolean;
 quiz?:boolean;
 onLeave?:()=>void;
};

export default function SiteHeader({actions,menu,home=false,ownProfile=false,quiz=false,onLeave}:HeaderProps){
 const {profile,ready}=useAccount();
 const lobby=quiz?'/quiz':'/';
 return <header className={'site-bar'+(home?' topbar lobby-topbar':onLeave?' topbar':'')}>
  <a className="site-wordmark" href={lobby} aria-label="Kikalmo · Salons"
   onClick={event=>{if(onLeave&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();onLeave();}}}>
   <AnimatedLogo/>
  </a>
  <div className="site-actions">
   {!home&&!onLeave&&<a href={lobby} className="site-action site-rooms" aria-label="Salons"><LayoutGrid size={18} aria-hidden="true"/><span>Salons</span></a>}
   {home&&<a className="site-action site-shop" href="/boutique" aria-label="Boutique"><ShoppingBag size={18} aria-hidden="true"/><span>Boutique</span></a>}
   {actions}
   {!ownProfile&&!onLeave&&<a href="/profil" className="site-action site-profile" aria-label="Mon profil" title="Mon profil">
    {ready&&profile?<Avatar value={profile.avatar} animated={false}/>:<UserRound size={20} aria-hidden="true"/>}
    <span>{ready&&profile?.name||'Mon profil'}</span>
   </a>}
   <MobileMenu>{menu}</MobileMenu>
  </div>
 </header>;
}
