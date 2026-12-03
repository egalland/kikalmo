'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {Bell,Menu,X} from 'lucide-react';
import useNotificationCount from '../hooks/useNotificationCount';
import GiftCodeModal from './GiftCodeModal';
import NotificationInbox from './NotificationInbox';

export default function MobileMenu({children,shopLabel="Boutique",activityHref="/statistiques"}:{children:ReactNode;shopLabel?:string;activityHref?:string|null}){
 const [giftOpen,setGiftOpen]=useState(false);
 const [inboxOpen,setInboxOpen]=useState(false);
 const unread=useNotificationCount();
 const unreadLabel=unread===1?'1 notification non lue':unread+' notifications non lues';
 const badge=unread>99?'99+':String(unread);
 const root=useRef<HTMLDetailsElement>(null),id=useId();

 useEffect(()=>{
  const outside=(e:PointerEvent)=>{if(root.current&&!root.current.contains(e.target as Node))root.current.open=false;};
  const resized=()=>{if(window.innerWidth>900&&root.current)root.current.open=false;};
  document.addEventListener('pointerdown',outside);
  window.addEventListener('resize',resized);
  return()=>{
   document.removeEventListener('pointerdown',outside);
   window.removeEventListener('resize',resized);
  };
 },[]);

 useEffect(()=>{
  if(inboxOpen)root.current?.querySelector<HTMLElement>('.notifications-dropdown')?.focus({preventScroll:true});
 },[inboxOpen]);

 function returnToMenu(){
  setInboxOpen(false);
  requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>('.inbox-menu-link')?.focus());
 }

 return <>
  <details ref={root} className="mobile-menu" onToggle={e=>{
   if(e.currentTarget.open)window.dispatchEvent(new Event('kikalmo-notifications-changed'));
   else setInboxOpen(false);
  }} onKeyDown={e=>{
   if(e.key==='Escape'&&root.current?.open){
    e.preventDefault();
    root.current.open=false;
    root.current.querySelector('summary')?.focus();
   }
  }}>
   <summary aria-label={unread?'Menu principal · '+unreadLabel:'Menu principal'} aria-controls={id}>
    <Menu className="menu-open-icon" size={20} aria-hidden="true"/>
    <X className="menu-close-icon" size={20} aria-hidden="true"/>
    <span>Menu</span>
    {unread>0&&<b className="menu-unread-badge" aria-hidden="true">{badge}</b>}
   </summary>
   {inboxOpen
    ? <section id={id} className="notifications-dropdown" aria-label="Notifications" tabIndex={-1}>
       <a className="notification-device-settings" href="/notifications">Notifications sur cet appareil</a>
       <NotificationInbox onBack={returnToMenu}/>
      </section>
    : <nav id={id} aria-label="Navigation principale" onClick={e=>{
       if((e.target as HTMLElement).closest('a,button')&&root.current)root.current.open=false;
      }}>
       <button type="button" className="inbox-menu-link"
         aria-label={unread?'Notifications · '+unreadLabel:'Notifications'}
         onClick={e=>{e.stopPropagation();setInboxOpen(true);}}>
        <Bell size={18} aria-hidden="true"/>Notifications{unread>0&&<b aria-hidden="true">{badge}</b>}
       </button>
       <a href="/compte" className="account-menu-link">Mon compte</a>
       <a href="/profil" className="account-menu-link">Mon profil</a>
       {activityHref&&<a href={activityHref} className="account-menu-link">Mon activité</a>}
       <div className="menu-shop-row">
        <a href="/boutique">{shopLabel}</a>
        <button type="button" className="gift-menu-button" onClick={()=>setGiftOpen(true)}>Code cadeau</button>
       </div>
       {children}
      </nav>}
  </details>
  {giftOpen&&<GiftCodeModal onClose={()=>setGiftOpen(false)}/>}
 </>;
}
