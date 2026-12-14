'use client';
import {useEffect,useRef,useState} from 'react';
import {Gift,Sparkles} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import AdventFresco,{type AdventDay} from '../components/AdventFresco';
import {GIFT_REVEAL_MS} from '../components/WoolGiftReveal';
import AdventGiftDialog from '../components/AdventGiftDialog';
import {CurrencyAmount} from '../components/Currency';
import Avatar from '../components/Avatar';
import {previewItem} from '../../lib/profile';
import SiteHeader from '../components/SiteHeader';
import './advent.css';
import './calendar-public.css';
import {ADVENT_DUPLICATE_COINS} from '../../lib/advent';
type Calendar={year:number;phase:'preview'|'active'|'ended';serverNow:number;connected:boolean;days:AdventDay[]};
type Reward={room:number;daily:number;items:{id:number;name:string}[];duplicateSkin:boolean};
const emptyDays=Array.from({length:24},(_,i)=>({day:i+1,claimed:false,unlocked:false}));
export default function Advent(){
 const account=useAccount(),[data,setData]=useState<Calendar|null>(null),[selected,setSelected]=useState(1),[openingDay,setOpeningDay]=useState<number|null>(null),[showCard,setShowCard]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reward,setReward]=useState<{day:number;value:Reward}|null>(null),[refresh,setRefresh]=useState(0),generation=useRef(0),calendarRequest=useRef(0),actionLock=useRef(false),initialized=useRef(false);
 useEffect(()=>{const mine=++generation.current,controller=new AbortController();setData(null);setReward(null);setError('');initialized.current=false;
 async function load(){const request=++calendarRequest.current;try{const r=await fetch('/api/advent',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]),cache:'no-store'}),body=await r.json() as Calendar&{error?:string};if(!r.ok)throw Error(body.error||'Calendrier indisponible.');if(mine===generation.current&&request===calendarRequest.current){setData(body);setError('');if(!initialized.current){setSelected(body.days.find(d=>d.unlocked&&!d.claimed)?.day||body.days.filter(d=>d.unlocked).at(-1)?.day||1);initialized.current=true;}}}catch(e){if(!controller.signal.aborted&&mine===generation.current&&request===calendarRequest.current)setError((e as Error).name==='TimeoutError'?'Connexion lente. Réessaie dans un instant.':(e as Error).message);}}
 void load();const focus=()=>{if(!document.hidden)void load();};const timer=setInterval(focus,45000);window.addEventListener('focus',focus);document.addEventListener('visibilitychange',focus);return()=>{generation.current++;controller.abort();clearInterval(timer);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);};
 },[account.ready,account.connected,refresh]);
 const days=data?.days||emptyDays,entry=days[selected-1],count=days.filter(d=>d.claimed).length,visibleReward=reward?.day===selected?reward:null;
 async function open(day=selected){
  const entry=days[day-1];
  if(actionLock.current||!data?.connected||!entry||(!entry.claimed&&!entry.unlocked))return;
  const reviewing=entry.claimed,mine=generation.current;
  actionLock.current=true;setBusy(true);setError('');setShowCard(reviewing);
  if(!reviewing)setOpeningDay(day);
  try{
   const signal=AbortSignal.timeout(15000);
   const r=reviewing
    ?await fetch('/api/advent?day='+day,{signal,cache:'no-store'})
    :await fetch('/api/advent',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({day})});
   const body=await r.json() as {error?:string;already:boolean;reward:Reward};
   if(!r.ok)throw Error(body.error||'Cadeau indisponible.');
   if(mine!==generation.current)return;
   setReward({day,value:body.reward});
   if(!reviewing){
    calendarRequest.current++;
    setData(s=>s?{...s,days:s.days.map(d=>d.day===day?{...d,claimed:true}:d)}:s);
    window.dispatchEvent(new Event('kikalmo-wallet-updated'));
    await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?1500:GIFT_REVEAL_MS));
   }
  }catch(e){if(mine===generation.current){setError((e as Error).message);setShowCard(true);}}
  finally{actionLock.current=false;setBusy(false);setOpeningDay(null);}
 }
 const select=(day:number)=>{if(actionLock.current)return;setSelected(day);setReward(null);if(data?.connected&&(days[day-1]?.claimed||days[day-1]?.unlocked))void open(day);else setShowCard(true);};

 const note = data?.phase === 'preview' ? 'Ouverture le 1er décembre à minuit, heure de Paris.'
  : data?.phase === 'ended' ? 'Calendrier terminé.'
  : days[23]?.unlocked ? 'Rattrapage jusqu’au 31 décembre.' : null;
 const date = `${selected}${selected === 1 ? 'er' : ''} décembre`;

 return <>
  <SiteHeader/>
  <main className="advent-page advent-public">
   <section className="calendar-hero" aria-labelledby="calendar-title">
    <h1 id="calendar-title">Calendrier de l’Avent</h1>
    {data?.connected && <span className="calendar-progress" role="img" aria-label={count+' cadeaux récupérés sur 24'}>
     <Gift size={18} aria-hidden="true"/>{count}/24
    </span>}
    {data?.phase === 'active' && !data.connected && <a className="calendar-signin" href="/compte">Se connecter pour jouer</a>}
    {note&&<p>{note}</p>}
   </section>

   <section className="calendar-scene" aria-label="Fresque des 24 cases">
    <AdventFresco days={days} selected={selected} onSelect={select} openingDay={openingDay} revealReward={reward?.value}/>
   </section>

   {error && !showCard && <div className="advent-error" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Réessayer</button></div>}
   {reward && !showCard && !openingDay && (
    <div className="fresco-result-note" role="status">
     <span>Cadeau récupéré</span>
     <button type="button" onClick={()=>{setSelected(reward.day);setShowCard(true);}}>Revoir</button>
    </div>
   )}

   {showCard && <AdventGiftDialog onClose={()=>setShowCard(false)} locked={busy}>
    <aside className={'advent-card'+(visibleReward?' revealed':'')} aria-live="polite">
     <h2>{date}</h2>
     {visibleReward ? (
      <>
       <div className="advent-reward">
        {visibleReward.value.room>0&&<CurrencyAmount amount={visibleReward.value.room} currency="room"/>}
        {visibleReward.value.daily>0&&<CurrencyAmount amount={visibleReward.value.daily} currency="daily"/>}
        {visibleReward.value.items.map(item=>(
         <div className="advent-skin" key={item.id}>
          {account.profile&&<Avatar value={previewItem(account.profile.avatar,item.id)} animated={false}/>}
          <strong>{item.name}</strong>
         </div>
        ))}
       </div>
       {visibleReward.value.duplicateSkin&&<p>Tu avais déjà ce cosmétique. Tu reçois {ADVENT_DUPLICATE_COINS} pièces à la place.</p>}
       {visibleReward.value.items.length>0&&<a className="advent-primary" href="/profil?vue=vestiaire"><Sparkles size={16} aria-hidden="true"/>Ouvrir le vestiaire</a>}
      </>
     ) : (
      <>
       <p>{busy?'Chargement du cadeau…':!data?'Chargement du calendrier…'
        :data.phase==='ended'?'Récupération terminée.'
        :!entry.unlocked?'Ouverture à minuit, heure de Paris.'
        :'Connecte-toi pour récupérer ce cadeau.'}</p>
       {!data?.connected&&entry.unlocked&&account.ready&&<a className="advent-primary" href="/compte">Se connecter</a>}
      </>
     )}
     {error&&<div className="advent-error" role="alert">{error}<button type="button" onClick={()=>entry.unlocked&&data?.connected?void open(selected):setRefresh(n=>n+1)}>Réessayer</button></div>}
    </aside>
   </AdventGiftDialog>}
  </main>
 </>;
}
