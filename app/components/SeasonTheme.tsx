'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {christmasActive} from '../../lib/cosmetics';
const SeasonContext=createContext({christmas:false,preview:false,setPreview:(_value:boolean)=>{}});
export const useSeason=()=>useContext(SeasonContext);
export default function SeasonTheme({children}:{children:React.ReactNode}){
 const [active,setActive]=useState(false);
 useEffect(()=>{try{sessionStorage.removeItem('kikalmo-noel-preview');}catch{}const update=()=>setActive(christmasActive());update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{document.body.dataset.season=active?'christmas':'auto';return()=>{delete document.body.dataset.season;};},[active]);
 return <SeasonContext.Provider value={{christmas:active,preview:false,setPreview:()=>{}}}>{active&&<div className="christmas-lights" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i}/>)}</div>}{children}</SeasonContext.Provider>;
}
