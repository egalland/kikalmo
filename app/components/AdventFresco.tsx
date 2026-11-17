'use client';
import {useEffect,useRef,useState} from 'react';
import {frescoHatch} from '../../lib/advent-layout';
import FrescoAmbience from './FrescoAmbience';
import WoolGiftReveal,{type RevealReward} from './WoolGiftReveal';
export type AdventDay={day:number;claimed:boolean;unlocked:boolean};
import {FRESCO_ART as ART} from '../../lib/fresco-art';
export default function AdventFresco({days,selected,onSelect,openingDay,revealReward,demo=false}:{days:AdventDay[];selected:number;onSelect:(day:number)=>void;openingDay?:number|null;revealReward?:RevealReward|null;demo?:boolean}){
 const [gift,setGift]=useState<{day:number;x:number;y:number}|null>(null);
 const confirmedOpening=!!days.find(d=>d.day===openingDay)?.claimed;
 useEffect(()=>{if(!openingDay||!confirmedOpening)return;setGift(null);const timer=setTimeout(()=>{const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${openingDay}"]`);if(el){const r=el.getBoundingClientRect();setGift({day:openingDay,x:r.left+r.width/2,y:r.top+r.height/2});}},450);return()=>clearTimeout(timer);},[openingDay,confirmedOpening]);
 useEffect(()=>{if(gift&&!days.find(d=>d.day===gift.day)?.claimed)setGift(null);},[days,gift]);
 const viewport=useRef<HTMLDivElement>(null),[overview,setOverview]=useState(false),[ambience,setAmbience]=useState(true);
 useEffect(()=>{for(const name of ['base','lid']){const image=new Image();image.src=`/seasonal/wool-gift-${name}.webp`;}const el=viewport.current;if(el)el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;},[]);
 useEffect(()=>{if(!openingDay)return;const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${openingDay}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});},[openingDay]);
 function find(){const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${selected}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});}
 return <div className="advent-fresco">{gift&&revealReward&&<WoolGiftReveal key={gift.day} {...gift} reward={revealReward!} onClose={()=>setGift(null)} demo={demo}/>}<div className="fresco-controls"><span>Les 24 numéros se cachent partout dans la fresque.</span><div><button type="button" aria-pressed={ambience} onClick={()=>setAmbience(v=>!v)}>{ambience?'Ambiance animée':'Ambiance calme'}</button><button type="button" onClick={()=>setOverview(v=>!v)}>{overview?'Explorer la fresque':'Vue d’ensemble'}</button><button type="button" onClick={find}>Trouver le cadeau {selected}</button></div></div><div className={'fresco-viewport'+(overview?' overview':'')} ref={viewport}><div className="fresco-stage"><img className="fresco-art" src={ART} width="1672" height="941" alt="Atelier de Noël Kikalmo en laine : Père Noël violet, lutin vert, renard mage turquoise, renne corail et pingouin jaune dans un chalet arrondi, avec cheminée, escalier courbe et sapin illuminé." fetchPriority="high"/><FrescoAmbience enabled={ambience}/>
 {days.map(d=>{const h=frescoHatch(d.day);return <button type="button" key={d.day} className={'fresco-present fresco-hatch '+(d.claimed?'opened':d.unlocked?'available':'locked')+(selected===d.day?' selected':'')+(openingDay===d.day?' opening':'')} style={{left:`${h.x}%`,top:`${h.y}%`,width:`${h.width}%`,height:`${h.height}%`,'--hatch-clip':h.clip,'--hatch-origin':h.hingeRight?'96% 50%':'4% 50%','--hatch-angle':h.hingeRight?'108deg':'-108deg'} as React.CSSProperties} data-advent-day={d.day} onClick={()=>onSelect(d.day)} aria-busy={openingDay===d.day} aria-label={`Case du ${d.day} décembre · ${d.claimed?'ouverte':d.unlocked?'disponible':'verrouillée'}`}>
  <span className="fresco-pocket" aria-hidden="true"><b>✦</b><small>{d.day}</small></span><span className="fresco-lid" aria-hidden="true"><span className="fresco-lid-front" style={{backgroundImage:`url(${ART})`,backgroundSize:h.backgroundSize,backgroundPosition:h.backgroundPosition}}><svg className="fresco-contour" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={h.outline}/></svg><b>{d.day}</b></span><span className="fresco-lid-back"/></span>
 </button>;})}
 <span className="fresco-opening-status" role="status">{openingDay?`La case ${openingDay} s’ouvre dans la fresque…`:''}</span>
 </div></div><p className="fresco-hint">Sur mobile, fais glisser la fresque pour l’explorer. Retrouve les numéros dans tout le décor.</p></div>;
}
