'use client';
import {createContext,useContext,useEffect,useState,type CSSProperties} from 'react';
import {Snowflake} from 'lucide-react';
import {christmasActive} from '../../lib/cosmetics';
const SeasonContext=createContext({christmas:false,preview:false,setPreview:(_value:boolean)=>{}});
export const useSeason=()=>useContext(SeasonContext);

function ChristmasSnow(){
 const [paused,setPaused]=useState(false);
 useEffect(()=>{
  const update=()=>setPaused(document.hidden);
  update();
  document.addEventListener('visibilitychange',update);
  return ()=>document.removeEventListener('visibilitychange',update);
 },[]);
 return <div className="christmas-snow" aria-hidden="true" data-paused={paused}>
  {Array.from({length:28},(_,i)=>{
   const duration=21+i%7*2;
   // Start at different heights, including on the first frame.
   const style={
    left:`${(i*44+12)%97}%`,
    animationDuration:`${duration}s`,
    animationDelay:`${-duration*((i*39+19)%100)/100}s`,
    '--snow-drift':`${(i%2?1:-1)*(12+i%7*3)}px`,
    '--snow-size':`${3+i%5}px`,
   } as CSSProperties;
   return <span key={i} style={style}>{i%3===0&&<Snowflake size={14+i%5} strokeWidth={2.25}/>}</span>;
  })}
 </div>;
}

export default function SeasonTheme({children}:{children:React.ReactNode}){
 const [active,setActive]=useState(false);
 useEffect(()=>{try{sessionStorage.removeItem('kikalmo-noel-preview');}catch{}const update=()=>setActive(christmasActive());update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{document.body.dataset.season=active?'christmas':'auto';return()=>{delete document.body.dataset.season;};},[active]);
 return <SeasonContext.Provider value={{christmas:active,preview:false,setPreview:()=>{}}}>
  {active&&<ChristmasSnow/>}
  {children}
 </SeasonContext.Provider>;
}
