'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import Avatar from './Avatar';
import {CurrencyAmount} from './Currency';
import {DEFAULT_AVATAR,previewItem} from '../../lib/profile';
export const GIFT_REVEAL_MS=4000;
export type RevealReward={room:number;daily:number;items:{id:number;name:string}[];duplicateSkin?:boolean};
const HUES=[0,115,205,285,35,85,245,335];
export default function WoolGiftReveal({day,x,y,reward,onClose,demo=false}:{day:number;x:number;y:number;reward:RevealReward;onClose:()=>void;demo?:boolean}){
 const [ready,setReady]=useState(false),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close();},[]);
 useEffect(()=>{const timer=setTimeout(()=>setReady(true),matchMedia('(prefers-reduced-motion: reduce)').matches?0:3500);return()=>clearTimeout(timer);},[]);
 const style={'--gift-x':`${x-innerWidth/2}px`,'--gift-y':`${y-innerHeight/2}px`,'--gift-hue':`${HUES[(day-1)%HUES.length]}deg`} as CSSProperties;
 useEffect(()=>{if(!ready)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[ready,onClose]);
 return createPortal(<dialog ref={dialog} onCancel={e=>{e.preventDefault();if(ready)onClose();}} className={'wool-reveal-overlay'+(ready?' complete':'')+(reward.items.length&&(reward.room||reward.daily)?' has-mixed':'')} role="dialog" aria-modal="true" aria-label={`Cadeau du ${day} décembre`} style={style}><div className="wool-reveal-dim"/><div className="wool-gift-flight"><div className="wool-gift-halo"/><div className="wool-parcel"><img className="wool-parcel-base" src="/seasonal/wool-gift-base.webp" alt=""/><img className="wool-parcel-lid" src="/seasonal/wool-gift-lid.webp" alt=""/></div><div className="wool-real-reward" aria-live="polite"><p className="wool-reward-date">{day} décembre</p><h2>C’est pour toi !</h2><div className="wool-reward-content">{reward.room>0&&<div className="wool-reward-money"><CurrencyAmount currency="room" amount={reward.room}/><strong>{reward.room===1?'pièce de laine':'pièces de laine'}</strong></div>}{reward.daily>0&&<div className="wool-reward-money"><CurrencyAmount currency="daily" amount={reward.daily}/><strong>{reward.daily===1?'étoile de laine':'étoiles de laine'}</strong></div>}{reward.items.map(item=><div className="wool-reward-skin" key={item.id}><Avatar value={previewItem(DEFAULT_AVATAR,item.id)} animated={false}/><strong>{item.name}</strong></div>)}</div>{reward.duplicateSkin&&<p>Cosmétique déjà possédé : remplacé par des pièces.</p>}<p className="wool-reward-saved">{demo?'Aperçu fictif · aucun cadeau réel attribué.':'Ton cadeau est enregistré.'}</p>{ready&&<button type="button" className="wool-reward-close" autoFocus onClick={onClose}>Continuer la découverte</button>}</div></div></dialog>,document.body);
}
