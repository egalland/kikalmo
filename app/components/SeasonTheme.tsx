'use client';
import {createContext,useContext,useEffect,useState,type CSSProperties} from 'react';
import {christmasActive} from '../../lib/cosmetics';
const SeasonContext=createContext({christmas:false,preview:false,setPreview:(_value:boolean)=>{}});
export const useSeason=()=>useContext(SeasonContext);
export default function SeasonTheme({children}:{children:React.ReactNode}){
 const [active,setActive]=useState(false);
 const [paused,setPaused]=useState(false);
 useEffect(()=>{try{sessionStorage.removeItem('kikalmo-noel-preview');}catch{}const update=()=>setActive(christmasActive());update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{document.body.dataset.season=active?'christmas':'auto';return()=>{delete document.body.dataset.season;};},[active]);
 useEffect(()=>{const update=()=>setPaused(document.hidden);update();document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 return <SeasonContext.Provider value={{christmas:active,preview:false,setPreview:()=>{}}}>
  {active&&<div className="christmas-atmosphere" aria-hidden="true" data-paused={paused}>
   <div className="christmas-lights">{Array.from({length:20},(_,i)=><i key={i} style={{animationDelay:`${-i*.7}s`}}/>)}</div>
   <div className="christmas-snow">{Array.from({length:22},(_,i)=><i key={i} style={{left:`${(i*47.3)%100}%`,width:3+i%4,height:3+i%4,animationDuration:`${22+i%7*3}s`,animationDelay:`${-i*3.7}s`,'--snow-drift':`${i%2?1:-1}00px`} as CSSProperties}/>)}</div>
  </div>}
  {children}
 </SeasonContext.Provider>;
}
