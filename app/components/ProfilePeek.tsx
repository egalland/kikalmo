'use client';
import {lazy,Suspense,useId,useLayoutEffect,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';

const PlayerShowcase=lazy(()=>import('./PlayerShowcase'));

export default function ProfilePeek({query,name,children,className}:{query:string;name:string;children:ReactNode;className?:string}){
 const dialog=useRef<HTMLDialogElement>(null), title=useId();
 const [open,setOpen]=useState(false);
 const href='/profil'+query;
 useLayoutEffect(()=>{
  if(open&&dialog.current&&!dialog.current.open) dialog.current.showModal();
 },[open]);
 function show(e:MouseEvent<HTMLAnchorElement>){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||
   typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal) return;
  e.preventDefault();
  setOpen(true);
 }
 return <>
  <a className={'profile-peek-link'+(className?' '+className:'')} href={href} onClick={show} aria-haspopup="dialog" aria-label={'Profil de '+name}>{children}</a>
  {open&&createPortal(<dialog className="profile-peek-dialog" ref={dialog} onClose={e=>{if(e.target===e.currentTarget&&!e.currentTarget.open)setOpen(false);}} onCancel={e=>e.stopPropagation()} aria-labelledby={title} onClick={e=>{
   e.stopPropagation();
   if(e.target===e.currentTarget) dialog.current?.close();
  }}>
   <div className="profile-peek-inner">
    <header><span id={title}>Profil joueur</span><button className="ui-close" type="button" autoFocus aria-label="Fermer le profil" onClick={()=>dialog.current?.close()}><X size={20} aria-hidden="true"/></button></header>
    <Suspense fallback={<p role="status">Chargement du profil…</p>}><PlayerShowcase query={query} compact/></Suspense>
    <footer><a href={href}>Ouvrir la fiche complète</a></footer>
   </div>
  </dialog>,document.body)}
 </>;
}
