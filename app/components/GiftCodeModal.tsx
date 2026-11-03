'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import GiftCodeEntry from './GiftCodeEntry';
import type {Wallet} from '../../lib/cosmetics';
export default function GiftCodeModal({onClose}:{onClose:()=>void}){
 const id=useId(),dialog=useRef<HTMLDivElement>(null),close=useRef(onClose);close.current=onClose;
 const [wallet,setWallet]=useState<Wallet|null>(null),[error,setError]=useState('');
 async function load(){setError('');try{const r=await fetch('/api/economy',{cache:'no-store'}),d=await r.json() as Wallet&{error?:string};if(!r.ok)throw Error(d.error||'Portefeuille indisponible.');setWallet(d);}catch(e){setError((e as Error).message);}}
 useEffect(()=>{void load();const previous=document.activeElement as HTMLElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.querySelector<HTMLInputElement>('input')?.focus();
 const keyboard=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current();}if(e.key==='Tab'){const fields=Array.from(dialog.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled)')||[]),first=fields[0],last=fields.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};document.addEventListener('keydown',keyboard,true);return()=>{document.removeEventListener('keydown',keyboard,true);document.body.style.overflow=overflow;((previous?.closest('details')?.querySelector('summary') as HTMLElement)||previous)?.focus();};},[]);
 return createPortal(<div className="modal-backdrop gift-modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div ref={dialog} className="gift-code-modal" role="dialog" aria-modal="true" aria-labelledby={id}><button type="button" className="close-modal" aria-label="Fermer le code cadeau" onClick={onClose}><X size={22}/></button><div className="eyebrow">UNE PETITE ATTENTION</div><h2 id={id}>Votre code cadeau</h2><p>Ajoutez vos pièces, étoiles ou cosmétiques à votre collection.</p>{error&&<p className="notice error" role="alert">{error} <button type="button" onClick={()=>void load()}>Réessayer</button></p>}<GiftCodeEntry wallet={wallet} onWallet={w=>{setWallet(w);window.dispatchEvent(new Event('kikalmo-wallet-updated'));}}/></div></div>,document.body);
}
