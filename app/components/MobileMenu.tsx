'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import GiftCodeModal from './GiftCodeModal';
import useNotificationCount from '../hooks/useNotificationCount';
import {Bell,Menu,X} from 'lucide-react';
/** Native disclosure: no modal focus trap, links and controls keep their usual keyboard behavior. */
export default function MobileMenu({children,shopLabel="Boutique"}:{children:ReactNode;shopLabel?:string}){
 const [giftOpen,setGiftOpen]=useState(false);
 const unread=useNotificationCount();
 const unreadLabel=unread===1?'1 notification non lue':unread+' notifications non lues';
 const badge=unread>99?'99+':String(unread);
 const root=useRef<HTMLDetailsElement>(null),id=useId();
 useEffect(()=>{
  const outside=(e:PointerEvent)=>{if(root.current&&!root.current.contains(e.target as Node))root.current.open=false;};
  const resized=()=>{if(window.innerWidth>900&&root.current)root.current.open=false;};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',resized);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',resized);};
 },[]);
 return <><details ref={root} className="mobile-menu" onToggle={e=>{if(e.currentTarget.open)window.dispatchEvent(new Event('kikalmo-notifications-changed'));}} onKeyDown={e=>{if(e.key==='Escape'&&root.current?.open){e.preventDefault();root.current.open=false;root.current.querySelector('summary')?.focus();}}}>
  <summary aria-label={unread?'Menu principal · '+unreadLabel:'Menu principal'} aria-controls={id}><Menu className="menu-open-icon" size={20} aria-hidden="true"/><X className="menu-close-icon" size={20} aria-hidden="true"/><span>Menu</span>{unread>0&&<b className="menu-unread-badge" aria-hidden="true">{badge}</b>}</summary>
  <nav id={id} aria-label="Navigation principale" onClick={e=>{if((e.target as HTMLElement).closest('a,button')&&root.current)root.current.open=false;}}><a href="/notifications" className="inbox-menu-link" aria-label={unread?'Notifications · '+unreadLabel:'Notifications'}><Bell size={18} aria-hidden="true"/>Notifications{unread>0&&<b aria-hidden="true">{badge}</b>}</a><a href="/compte" className="account-menu-link">Mon compte</a><a href="/historique" className="account-menu-link">Mes parties</a><div className="menu-shop-row"><a href="/boutique">{shopLabel}</a><button type="button" className="gift-menu-button" onClick={()=>setGiftOpen(true)}>Code cadeau</button></div>{children}</nav>
 </details>{giftOpen&&<GiftCodeModal onClose={()=>setGiftOpen(false)}/>}</>;
}
