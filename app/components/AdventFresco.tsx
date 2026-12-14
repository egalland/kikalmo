'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Pause,Play,ZoomIn,ZoomOut} from 'lucide-react';
import {frescoHatch} from '../../lib/advent-layout';
import FrescoAmbience from './FrescoAmbience';
import FrescoMinimap from './FrescoMinimap';
import WoolGiftReveal,{type RevealReward} from './WoolGiftReveal';
export type AdventDay={day:number;claimed:boolean;unlocked:boolean};
import {FRESCO_ART as ART} from '../../lib/fresco-art';
export default function AdventFresco({days,selected,onSelect,openingDay,revealReward,demo=false}:{days:AdventDay[];selected:number;onSelect:(day:number)=>void;openingDay?:number|null;revealReward?:RevealReward|null;demo?:boolean}){
 const [gift,setGift]=useState<{day:number;x:number;y:number}|null>(null);
 const confirmedOpening=!!days.find(d=>d.day===openingDay)?.claimed;
 useEffect(()=>{if(!openingDay||!confirmedOpening)return;setGift(null);const timer=setTimeout(()=>{const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${openingDay}"]`);if(el){const r=el.getBoundingClientRect();setGift({day:openingDay,x:r.left+r.width/2,y:r.top+r.height/2});}},450);return()=>clearTimeout(timer);},[openingDay,confirmedOpening]);
 useEffect(()=>{if(gift&&!days.find(d=>d.day===gift.day)?.claimed)setGift(null);},[days,gift]);
 const viewport=useRef<HTMLDivElement>(null),[overview,setOverview]=useState(false),[ambience,setAmbience]=useState(true),[explicitMotion,setExplicitMotion]=useState(false);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{if(media.matches){setAmbience(false);setExplicitMotion(false);}};sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync);},[]);
 useEffect(()=>{for(const name of ['base','lid']){const image=new Image();image.src=`/seasonal/wool-gift-${name}.webp`;}},[]);
 const zoomCenter=useRef(.5);
 useLayoutEffect(()=>{
  const el=viewport.current;
  if(el&&!overview)el.scrollLeft=el.scrollWidth*zoomCenter.current-el.clientWidth/2;
 },[overview]);
 function toggleOverview(){
  const el=viewport.current;
  if(!overview&&el?.scrollWidth)zoomCenter.current=(el.scrollLeft+el.clientWidth/2)/el.scrollWidth;
  setOverview(!overview);
 }
 useEffect(()=>{if(!openingDay)return;const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${openingDay}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});},[openingDay]);
 function find(){const el=viewport.current?.querySelector<HTMLElement>(`[data-advent-day="${selected}"]`);el?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest',inline:'center'});}
 return <div className="advent-fresco">{gift&&revealReward&&<WoolGiftReveal key={gift.day} {...gift} reward={revealReward!} onClose={()=>setGift(null)} demo={demo}/>}
 <div className="fresco-controls">
  {!demo&&<FrescoMinimap viewport={viewport} overview={overview}/>}
  {demo&&<span>Retrouve les 24 cases.</span>}
  <div>
   <button type="button" aria-label={ambience?'Mettre en pause la fresque':'Animer la fresque'}
    onClick={()=>{setAmbience(v=>!v);setExplicitMotion(true);}}>
    {ambience?<Pause size={17} aria-hidden="true"/>:<Play size={17} aria-hidden="true"/>}
    <span>{ambience?'Pause':'Animer'}</span>
   </button>
   <button type="button" onClick={toggleOverview}>
    {overview?<ZoomIn size={17} aria-hidden="true"/>:<ZoomOut size={17} aria-hidden="true"/>}
    {overview?'Explorer':'Vue entière'}
   </button>
   {demo&&<button type="button" onClick={find}>Trouver la case {selected}</button>}
  </div>
 </div>
 <div className={'fresco-viewport'+(overview?' overview':'')} ref={viewport}><div className="fresco-stage"><img className="fresco-art" src={ART} width="1672" height="941" alt="Atelier de Noël Kikalmo en laine : Père Noël violet, lutin vert, renard mage turquoise, renne corail et pingouin jaune dans un chalet arrondi, avec cheminée, escalier courbe et sapin illuminé." fetchPriority="high"/><FrescoAmbience enabled={ambience} forceMotion={explicitMotion&&ambience}/>
 {days.map(d=>{const h=frescoHatch(d.day);return <button type="button" key={d.day} className={'fresco-present fresco-hatch '+(d.claimed?'opened':d.unlocked?'available':'locked')+(selected===d.day?' selected':'')+(openingDay===d.day?' opening':'')} style={{left:`${h.x}%`,top:`${h.y}%`,width:`${h.width}%`,height:`${h.height}%`,'--hatch-lining':h.lining,'--hatch-clip':h.clip,'--hatch-origin':`${h.hingeX}% 50%`,'--hatch-label-x':`${h.label[0]}%`,'--hatch-label-y':`${h.label[1]}%`,'--hatch-angle':h.hingeRight?'150deg':'-150deg'} as React.CSSProperties} data-advent-day={d.day} onClick={()=>onSelect(d.day)} aria-busy={openingDay===d.day} aria-label={`Case du ${d.day} décembre · ${d.claimed?'ouverte':d.unlocked?'disponible':'verrouillée'}`}>
  <span className="fresco-pocket" aria-hidden="true"><svg className="fresco-pocket-edge" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={h.outline}/><path d={h.outline}/><path d={h.outline}/></svg><small>✓ {d.day}</small></span><span className="fresco-lid" aria-hidden="true"><span className="fresco-lid-front" style={{backgroundImage:`url(${ART})`,backgroundSize:h.backgroundSize,backgroundPosition:h.backgroundPosition}}><svg className="fresco-contour" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={h.outline}/></svg><b>{d.day}</b></span><span className="fresco-lid-back"><svg className="fresco-reverse-stitch" viewBox="0 0 100 100" preserveAspectRatio="none"><path d={h.outline}/></svg></span></span>
 </button>;})}
 <span className="fresco-opening-status" role="status">{openingDay?`La case ${openingDay} s’ouvre dans la fresque…`:''}</span>
 </div></div>{demo&&<p className="fresco-hint">Fais glisser la fresque pour l’explorer.</p>}</div>;
}
