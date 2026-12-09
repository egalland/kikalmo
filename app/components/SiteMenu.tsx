'use client';
import {useEffect,useId,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import {Bell,ChevronDown,Menu,X,Volume2,VolumeX,WholeWord,Gamepad2,CalendarDays,Medal,ChartColumn,Shirt,Users,UserRound,ShoppingBag,Gift,BookOpen} from 'lucide-react';
import {lobbyHref} from '../../lib/lobby.mjs';
import type {StatsMode} from '../../lib/stats';
import useNotificationCount from '../hooks/useNotificationCount';
import GiftCodeModal from './GiftCodeModal';
import NotificationInbox from './NotificationInbox';
import {useSeason} from './SeasonTheme';

type GameMode=Exclude<StatsMode,'all'>;
type MenuPage='words'|'quiz'|'advent'|'shop'|'profile'|'activity'|'account'|'notifications'|'rules';

export type SiteMenuProps={
 current?: MenuPage;
 mode?: GameMode;
 onLobbyClick?: (event:MouseEvent<HTMLAnchorElement>,mode:GameMode)=>void;
 character?: {label:string;disabled?:boolean;open:()=>void};
 friends?: {pending:number;open:()=>void};
 sound?: {enabled:boolean;toggle:()=>void};
 onRules?: ()=>void;
 roomSwitcher?: ReactNode;
};

export default function SiteMenu({current,mode,onLobbyClick,character,friends,sound,onRules,roomSwitcher}:SiteMenuProps){
 const [giftOpen,setGiftOpen]=useState(false);
 const [inboxOpen,setInboxOpen]=useState(false);
 const [roomsOpen,setRoomsOpen]=useState(false);
 const {christmas}=useSeason();
 const unread=useNotificationCount();
 const unreadLabel=unread===1?'1 notification non lue':unread+' notifications non lues';
 const badge=unread>99?'99+':String(unread);
 const root=useRef<HTMLDetailsElement>(null),id=useId();
 const lobby=lobbyHref(mode);
 const currentPage=(page:MenuPage)=>current===page?'page':undefined;

 useEffect(()=>{
  const outside=(event:PointerEvent)=>{
   if(root.current&&!root.current.contains(event.target as Node))root.current.open=false;
  };
  document.addEventListener('pointerdown',outside);
  return()=>document.removeEventListener('pointerdown',outside);
 },[]);

 useEffect(()=>{
  if(inboxOpen)root.current?.querySelector<HTMLElement>('.notifications-dropdown')?.focus({preventScroll:true});
 },[inboxOpen]);

 function returnToMenu(){
  setInboxOpen(false);
  requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>('.inbox-menu-link')?.focus());
 }

 return <>
  <details ref={root} className="site-menu" onToggle={event=>{
   if(event.target!==event.currentTarget)return;
   if(event.currentTarget.open)window.dispatchEvent(new Event('kikalmo-notifications-changed'));
   else {setInboxOpen(false);setRoomsOpen(false);}
  }} onKeyDown={event=>{
   if(event.key==='Escape'&&root.current?.open){
    event.preventDefault();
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
    : <nav id={id} aria-label="Navigation principale" onClick={event=>{
       const item=(event.target as Element).closest('a,button');
       if(!item||!root.current)return;
       if(item.tagName==='BUTTON'||event.defaultPrevented)root.current.querySelector('summary')?.focus();
       root.current.open=false;
      }}>
       <div className="site-menu-group">
        <p>Jouer</p>
        <a href="/" aria-current={currentPage('words')} onClick={event=>onLobbyClick?.(event,'words')}><WholeWord size={17} aria-hidden="true"/>Salons Kikalmo</a>
        <a href="/quiz" aria-current={currentPage('quiz')} onClick={event=>onLobbyClick?.(event,'quiz')}><Gamepad2 size={17} aria-hidden="true"/>Salons Quiz</a>
        {roomSwitcher&&<details className="menu-room-switcher" open={roomsOpen} onToggle={event=>setRoomsOpen(event.currentTarget.open)}>
         <summary>Changer de salon <ChevronDown size={16} aria-hidden="true"/></summary>
         {roomsOpen&&roomSwitcher}
        </details>}
        {(christmas||current==='advent')&&<a href="/avent" aria-current={currentPage('advent')}><CalendarDays size={17} aria-hidden="true"/>Calendrier de l’Avent</a>}
       </div>
       <div className="site-menu-group">
        <p>Mon espace</p>
        <a href="/profil" aria-current={currentPage('profile')}><Medal size={17} aria-hidden="true"/>Mon profil et mes écussons</a>
        <a href={mode?'/statistiques?mode='+mode:'/statistiques'} aria-current={currentPage('activity')}><ChartColumn size={17} aria-hidden="true"/>Mon activité</a>
        {character
         ? <button type="button" disabled={character.disabled} onClick={character.open}><Shirt size={17} aria-hidden="true"/>{character.label}</button>
         : <a href={lobby+'?character'}><Shirt size={17} aria-hidden="true"/>Mon personnage</a>}
        {friends
         ? <button type="button" onClick={friends.open}><Users size={17} aria-hidden="true"/>Mes amis{friends.pending>0&&<span className="menu-pending">{friends.pending} {friends.pending===1?'demande':'demandes'}</span>}</button>
         : <a href={lobby+'?amis=1'}><Users size={17} aria-hidden="true"/>Mes amis</a>}
        <a href="/compte" aria-current={currentPage('account')}><UserRound size={17} aria-hidden="true"/>Mon compte</a>
       </div>
       <div className="site-menu-group">
        <p>Boutique et réglages</p>
        <a href="/boutique" aria-current={currentPage('shop')}><ShoppingBag size={17} aria-hidden="true"/>Boutique</a>
        <button type="button" onClick={()=>setGiftOpen(true)}><Gift size={17} aria-hidden="true"/>Code cadeau</button>
        {current==='notifications'
         ? <a href="/notifications" aria-current="page"><Bell size={17} aria-hidden="true"/>Notifications</a>
         : <button type="button" className="inbox-menu-link"
           aria-label={unread?'Notifications · '+unreadLabel:'Notifications'}
           onClick={event=>{event.stopPropagation();setInboxOpen(true);}}>
            <Bell size={18} aria-hidden="true"/>Notifications{unread>0&&<b aria-hidden="true">{badge}</b>}
           </button>}
        {sound&&<button type="button" aria-pressed={sound.enabled} onClick={event=>{event.stopPropagation();sound.toggle();}}>
         {sound.enabled?<Volume2 size={17} aria-hidden="true"/>:<VolumeX size={17} aria-hidden="true"/>}Son du jeu <span className="menu-pending">{sound.enabled?'Activé':'Coupé'}</span>
        </button>}
        {onRules
         ? <button type="button" aria-haspopup="dialog" onClick={onRules}><BookOpen size={17} aria-hidden="true"/>Règles du jeu</button>
         : <a href="/regles-du-jeu" aria-current={currentPage('rules')}><BookOpen size={17} aria-hidden="true"/>Règles du jeu</a>}
       </div>
      </nav>}
  </details>
  {giftOpen&&<GiftCodeModal onClose={()=>setGiftOpen(false)}/>}
 </>;
}
