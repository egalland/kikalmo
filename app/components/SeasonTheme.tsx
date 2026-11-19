'use client';
import {createContext,useContext,useEffect,useState,useRef} from 'react';
import {christmasActive} from '../../lib/cosmetics';
const SeasonContext=createContext({christmas:false,preview:false,setPreview:(_value:boolean)=>{}});
export const useSeason=()=>useContext(SeasonContext);
export default function SeasonTheme({children}:{children:React.ReactNode}){
 const mounted=useRef(false);
 const [preview,setPreview]=useState(false),[active,setActive]=useState(false);
 useEffect(()=>{const query=new URLSearchParams(location.search).get('saison');mounted.current=true;setPreview(query==='noel'||query!=='auto'&&sessionStorage.getItem('kikalmo-noel-preview')==='1');const update=()=>setActive(christmasActive());update();const timer=setInterval(update,60000);return()=>clearInterval(timer);},[]);
 const christmas=preview||active;
 useEffect(()=>{if(!mounted.current)return;document.body.dataset.season=christmas?'christmas':'auto';sessionStorage.setItem('kikalmo-noel-preview',preview?'1':'0');return()=>{delete document.body.dataset.season;};},[christmas,preview]);
 function changePreview(value:boolean){setPreview(value);const url=new URL(location.href);if(value)url.searchParams.set('saison','noel');else url.searchParams.delete('saison');history.replaceState(null,'',url);}
 return <SeasonContext.Provider value={{christmas,preview,setPreview:changePreview}}>{christmas&&<div className="christmas-lights" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i}/>)}</div>}{children}{preview&&<aside className="christmas-preview-bar" aria-label="Aperçu du thème de Noël"><span>Aperçu Noël · collection du 1ᵉʳ décembre au 6 janvier</span><button type="button" onClick={()=>changePreview(false)}>Revenir au thème actuel</button></aside>}</SeasonContext.Provider>;
}
