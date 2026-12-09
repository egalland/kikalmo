'use client';
import {X} from 'lucide-react';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import Avatar from './Avatar';
import {CurrencyAmount,CurrencyIcon} from './Currency';
import {DEFAULT_AVATAR,previewItem} from '../../lib/profile';
import './wool-gift.css';
import {giftChoreography,GIFT_LOOT_MS,GIFT_RECAP_MS} from '../../lib/gift-choreography';
export const GIFT_REVEAL_MS=GIFT_RECAP_MS+500;
export type RevealReward={room:number;daily:number;items:{id:number;name:string}[];duplicateSkin?:boolean};
const HUES=[0,115,205,285,35,85,245,335];
const CONFETTI_COLORS=['#efbb58','#e77971','#9dc7aa','#caa3d5','#e9d6a7','#78b9be'];
const CONFETTI=Array.from({length:30},(_,index)=>{
 const angle=Math.PI*(.12+.76*index/29);
 const radius=100+index*37%85;
 return {
  x:Math.round(Math.cos(angle)*radius*1.13),
  y:Math.round(-Math.sin(angle)*radius),
  drift:index*17%33-16,
  delay:index*13%92,
  duration:800+index*101%480,
  size:6+index*7%10,
  spin:(index%2?-1:1)*(75+index*23%210),
  color:CONFETTI_COLORS[index%CONFETTI_COLORS.length],
  shape:['star','tuft','petal','tuft','petal'][index%5],
 };
});
type Loot={key:string;kind:'room'|'daily'|'skin';amount?:number;item?:RevealReward['items'][number]};
export default function WoolGiftReveal({day,x,y,reward,onClose,demo=false}:{day:number;x:number;y:number;reward:RevealReward;onClose:()=>void;demo?:boolean}){
 const [ready,setReady]=useState(false),dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>el?.close();},[]);
 useEffect(()=>{const timer=setTimeout(()=>setReady(true),matchMedia('(prefers-reduced-motion: reduce)').matches?0:GIFT_RECAP_MS);return()=>clearTimeout(timer);},[]);
 const choreography=giftChoreography(day);
 const loot:Loot[]=[...(reward.room>0?[{key:'coins',kind:'room' as const,amount:reward.room}]:[]),...(reward.daily>0?[{key:'stars',kind:'daily' as const,amount:reward.daily}]:[]),...reward.items.map(item=>({key:'skin'+item.id,kind:'skin' as const,item}))];
 const style={'--gift-x':`${x-innerWidth/2}px`,'--gift-y':`${y-innerHeight/2}px`,'--burst-at':`${choreography.burstAt}ms`,'--burst-side':choreography.direction,'--loot-duration':`${GIFT_LOOT_MS}ms`,'--gift-hue':`${HUES[(day-1)%HUES.length]}deg`} as CSSProperties;
 function slot(index:number){if(loot.length===1)return {x:0,y:loot[0].kind==='skin'?-210:-205};if(loot.length===2)return {x:index===0?-86:86,y:-205};return loot[index].kind==='skin'?{x:0,y:-275}:{x:index===0?-96:96,y:-165};}
 return createPortal(<dialog ref={dialog} onCancel={e=>{e.preventDefault();if(ready)onClose();}} className={'gift-dialog'+(ready?' recap':'')} aria-label={`Cadeau du ${day} décembre`} data-opening={choreography.gesture} style={style}><div className="gift-backdrop"/>{ready&&<button type="button" className="ui-close" aria-label="Fermer le récapitulatif du cadeau" onClick={onClose}><X size={20} aria-hidden="true"/></button>}<div className="gift-stage"><div className="gift-warmth"/><div className="gift-opening" aria-hidden="true"><p className="gift-opening-date">{day} décembre</p><div className="gift-box"><img className="gift-box-back" src="/seasonal/wool-gift-base.webp" alt=""/><div className="gift-burst">
  <div className="gift-mouth-glow"/>
  {CONFETTI.map((piece,index)=><i key={index} className="gift-confetti" data-shape={piece.shape}
   style={{'--piece-x':`${piece.x}px`,'--piece-y':`${piece.y}px`,'--piece-drift':`${piece.drift}px`,
    '--piece-delay':`${piece.delay}ms`,'--piece-duration':`${piece.duration}ms`,
    '--piece-size':`${piece.size}px`,'--piece-spin':`${piece.spin}deg`,'--piece-color':piece.color} as CSSProperties}/>)}
 </div>
 {loot.map((entry,i)=>{const target=slot(i);return <div key={entry.key} className={'gift-loot '+(entry.kind==='skin'?'gift-loot-skin':'gift-loot-money')} style={{'--loot-x':`${target.x}px`,'--loot-y':`${target.y}px`,'--loot-delay':`${choreography.burstAt+95+i*choreography.stagger}ms`,'--loot-tilt':`${i%2?8:-8}deg`} as CSSProperties}><div className="gift-loot-art">{entry.kind==='skin'?<Avatar value={previewItem(DEFAULT_AVATAR,entry.item!.id)} animated={false}/>:<div className="gift-token-cluster"><CurrencyIcon currency={entry.kind}/><CurrencyIcon currency={entry.kind}/><CurrencyIcon currency={entry.kind}/><strong>+{entry.amount}</strong></div>}</div><span>{entry.kind==='skin'?entry.item!.name:entry.kind==='room'?'Pièces de laine':'Étoiles de laine'}</span></div>;})}
 <img className="gift-box-front" src="/seasonal/wool-gift-base.webp" alt=""/><img className="gift-box-lid" src="/seasonal/wool-gift-lid.webp" alt=""/></div></div>
 <div className="gift-summary" aria-hidden={!ready} aria-live={ready?'polite':'off'}><p className="gift-summary-date">{day} décembre</p><h2>C’est pour toi !</h2><div className="gift-summary-content">{reward.room>0&&<div className="gift-summary-money"><CurrencyAmount currency="room" amount={reward.room}/><strong>{reward.room===1?'pièce de laine':'pièces de laine'}</strong></div>}{reward.daily>0&&<div className="gift-summary-money"><CurrencyAmount currency="daily" amount={reward.daily}/><strong>{reward.daily===1?'étoile de laine':'étoiles de laine'}</strong></div>}{reward.items.map(item=><div className="gift-summary-skin" key={item.id}><Avatar value={previewItem(DEFAULT_AVATAR,item.id)} animated={false}/><strong>{item.name}</strong></div>)}</div>{reward.duplicateSkin&&<p>Cosmétique déjà possédé : remplacé par des pièces.</p>}<p className="gift-summary-saved">{demo?'Aperçu fictif · aucun cadeau réel attribué.':'Ton cadeau est enregistré.'}</p>{ready&&<button type="button" className="gift-summary-close" autoFocus onClick={onClose}>Continuer la découverte</button>}</div></div></dialog>,document.body);
}
