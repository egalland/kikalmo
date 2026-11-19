'use client';
import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import GiftCodeModal from './GiftCodeModal';
import {Menu,X} from 'lucide-react';
/** Native disclosure: no modal focus trap, links and controls keep their usual keyboard behavior. */
export default function MobileMenu({children,shopLabel="Boutique"}:{children:ReactNode;shopLabel?:string}){
 const [giftOpen,setGiftOpen]=useState(false);
 const root=useRef<HTMLDetailsElement>(null),id=useId();
 useEffect(()=>{
  const outside=(e:PointerEvent)=>{if(root.current&&!root.current.contains(e.target as Node))root.current.open=false;};
  const resized=()=>{if(window.innerWidth>900&&root.current)root.current.open=false;};
  document.addEventListener('pointerdown',outside);window.addEventListener('resize',resized);
  return()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',resized);};
 },[]);
 return <><details ref={root} className="mobile-menu" onKeyDown={e=>{if(e.key==='Escape'&&root.current?.open){e.preventDefault();root.current.open=false;root.current.querySelector('summary')?.focus();}}}>
  <summary aria-label="Menu principal" aria-controls={id}><Menu className="menu-open-icon" size={20} aria-hidden="true"/><X className="menu-close-icon" size={20} aria-hidden="true"/><span>Menu</span></summary>
  <nav id={id} aria-label="Navigation principale" onClick={e=>{if((e.target as HTMLElement).closest('a,button')&&root.current)root.current.open=false;}}><a href="/compte" className="account-menu-link">Mon compte</a><a href="/historique" className="account-menu-link">Mes parties</a><div className="menu-shop-row"><a href="/boutique">{shopLabel}</a><button type="button" className="gift-menu-button" onClick={()=>setGiftOpen(true)}>Code cadeau</button></div>{children}</nav>
 </details>{giftOpen&&<GiftCodeModal onClose={()=>setGiftOpen(false)}/>}</>;
}
