'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {FRESCO_ART} from '../../lib/fresco-art';
import {FRESCO_LAMPS,FRESCO_STEAM,FRESCO_MOON} from '../../lib/fresco-motion';
import './fresco-ambience.css';
/** CSS/SVG scene layers work without Canvas, image readback or a JavaScript frame loop. */
function photoPatch(left:number,top:number,width:number,height:number):CSSProperties{
 const x=left/1672*100,y=top/941*100,w=width/1672*100,h=height/941*100;
 return {left:`${x}%`,top:`${y}%`,width:`${w}%`,height:`${h}%`,'--patch-size':`${10000/w}% ${10000/h}%`,'--patch-position':`${x/(100-w)*100}% ${y/(100-h)*100}%`} as CSSProperties;
}
export default function FrescoAmbience({enabled,forceMotion=false}:{enabled:boolean;forceMotion?:boolean}){
 const [foreground,setForeground]=useState(true);
 useEffect(()=>{const sync=()=>setForeground(!document.hidden);sync();document.addEventListener('visibilitychange',sync);return()=>document.removeEventListener('visibilitychange',sync);},[]);
 return <div className="fresco-live" data-enabled={enabled&&foreground} data-force={forceMotion} aria-hidden="true" style={{'--fresco-photo':`url(${FRESCO_ART})`} as CSSProperties}>
  <div className="scene-fire-patch" style={photoPatch(76,529,135,151)}><div className="scene-fire-photo"/></div>
  <div className="scene-steam-patch" style={photoPatch(1203,539,120,93)}><div className="scene-steam-photo"/></div>
  {FRESCO_LAMPS.map(([x,y],i)=><i key={i} className={'scene-lamp'+(i===5?' scene-star-light':'')} style={{left:`${x}%`,top:`${y}%`,'--light-period':`${11.7+i*.63}s`,'--light-delay':`${-i*3.73}s`} as CSSProperties}/>)}
  <i className="scene-moon-halo" style={{left:`${FRESCO_MOON[0]}%`,top:`${FRESCO_MOON[1]}%`}}/>
  {FRESCO_STEAM.map(([x,y],cup)=><svg key={cup} className="scene-cocoa-steam" viewBox="0 0 100 160" style={{left:`${x}%`,top:`${y}%`}}>{[0,1,2].map(strand=><path key={strand} className="scene-steam-wisp" d={strand%2?'M50 155 C25 133 72 114 53 93 S24 55 53 30 S69 9 51 1':'M50 155 C73 136 29 117 49 94 S76 63 50 43 S32 19 51 1'} style={{'--steam-period':`${11.5+cup*2.4+strand*2.7}s`,'--steam-delay':`${-strand*4.7-cup*2.3}s`} as CSSProperties}/>)}</svg>)}
  {[0,1].map(pane=><div className={'scene-snow-pane scene-snow-pane-'+pane} key={pane}>{Array.from({length:12},(_,i)=><i key={i} className="scene-snowflake" style={{left:`${(i*31+pane*17)%100}%`,'--snow-period':`${14.3+i*.81}s`,'--snow-delay':`${-i*2.37-pane*4}s`} as CSSProperties}/>)}</div>)}
 </div>;
}
