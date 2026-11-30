'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Gift,Sparkles,Check,Lock} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import AdventFresco,{type AdventDay} from '../components/AdventFresco';
import {GIFT_REVEAL_MS} from '../components/WoolGiftReveal';
import AdventGiftDialog from '../components/AdventGiftDialog';
import {CurrencyAmount} from '../components/Currency';
import Avatar from '../components/Avatar';
import {previewItem} from '../../lib/profile';
import WalletBalance from '../components/WalletBalance';
import './advent.css';
import './calendar-public.css';
import {ADVENT_DUPLICATE_COINS} from '../../lib/advent';
type Calendar={year:number;phase:'preview'|'active'|'ended';serverNow:number;connected:boolean;days:AdventDay[]};
type Reward={room:number;daily:number;items:{id:number;name:string}[];duplicateSkin:boolean};
const emptyDays=Array.from({length:24},(_,i)=>({day:i+1,claimed:false,unlocked:false}));
export default function Advent(){
 const account=useAccount(),[data,setData]=useState<Calendar|null>(null),[selected,setSelected]=useState(1),[openingDay,setOpeningDay]=useState<number|null>(null),[showCard,setShowCard]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reward,setReward]=useState<{day:number;value:Reward}|null>(null),[refresh,setRefresh]=useState(0),generation=useRef(0),calendarRequest=useRef(0),actionLock=useRef(false),initialized=useRef(false);
 useEffect(()=>{const mine=++generation.current,controller=new AbortController();setData(null);setReward(null);setError('');initialized.current=false;
 async function load(){const request=++calendarRequest.current;try{const r=await fetch('/api/advent',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]),cache:'no-store'}),body=await r.json() as Calendar&{error?:string};if(!r.ok)throw Error(body.error||'Calendrier indisponible.');if(mine===generation.current&&request===calendarRequest.current){setData(body);setError('');if(!initialized.current){setSelected(body.days.find(d=>d.unlocked&&!d.claimed)?.day||body.days.filter(d=>d.unlocked).at(-1)?.day||1);initialized.current=true;}}}catch(e){if(!controller.signal.aborted&&mine===generation.current&&request===calendarRequest.current)setError((e as Error).name==='TimeoutError'?'Le village met du temps à répondre. Réessaie dans un instant.':(e as Error).message);}}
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

 const available = days.filter(day => day.unlocked).at(-1)?.day;
 const progress = data?.phase === 'preview' ? 'Ouverture le 1er décembre à minuit, heure de Paris.'
  : data?.phase === 'ended' ? 'Calendrier terminé.'
  : data ? available === 24 ? 'Rattrapage jusqu’au 31 décembre.' : 'Une nouvelle case chaque jour à minuit.'
  : 'Du 1er au 24 décembre';
 const date = `${selected}${selected === 1 ? 'er' : ''} décembre`;

 return (
  <main className="advent-page advent-public">
   <header className="advent-header">
    <a href="/" className="advent-back"><ArrowLeft size={17} aria-hidden="true"/> Kikalmo</a>
    <WalletBalance/>
   </header>

   <section className="calendar-hero" aria-labelledby="calendar-title">
    <div>
     <h1 id="calendar-title">Calendrier de l’Avent</h1>
     <p>{progress}</p>
    </div>
    {data?.connected && <span className="calendar-progress">{count} / 24 cadeaux récupérés</span>}
    {data?.phase === 'active' && !data.connected && <a className="calendar-signin" href="/compte">Se connecter pour ouvrir une case</a>}
   </section>

   <section className="calendar-scene" aria-label="Fresque des 24 cases">
    <AdventFresco days={days} selected={selected} onSelect={select} openingDay={openingDay} revealReward={reward?.value}/>
   </section>

   {error && !showCard && <div className="advent-error" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Réessayer</button></div>}
   {reward && !showCard && !openingDay && (
    <div className="fresco-result-note" role="status">
     <span>Cadeau du {reward.day} décembre récupéré.</span>
     <button type="button" onClick={()=>{setSelected(reward.day);setShowCard(true);}}>Revoir le cadeau</button>
    </div>
   )}

   <details className="advent-days" aria-label="Choisir une case">
    <summary>Les 24 cases</summary>
    <div className="advent-day-grid">
     {days.map(day=>(
      <button type="button" key={day.day} onClick={()=>select(day.day)} disabled={busy}
       aria-pressed={selected===day.day} className={day.claimed?'claimed':day.unlocked?'available':'locked'}
       aria-label={`${day.day} décembre · ${day.claimed?'cadeau récupéré':day.unlocked?'disponible':'verrouillé'}`}>
       <span>{String(day.day).padStart(2,'0')}</span>
       {day.claimed?<Check size={15} aria-hidden="true"/>:day.unlocked?<Gift size={15} aria-hidden="true"/>:<Lock size={12} aria-hidden="true"/>}
      </button>
     ))}
    </div>
   </details>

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
       <p>{visibleReward.value.duplicateSkin?`Cosmétique déjà possédé, remplacé par ${ADVENT_DUPLICATE_COINS} pièces.`:'Cadeau enregistré sur ton compte.'}</p>
       {visibleReward.value.items.length>0&&<a className="advent-primary" href="/?character">Voir mon vestiaire <Sparkles size={16} aria-hidden="true"/></a>}
      </>
     ) : (
      <>
       <p>{busy?'Chargement du cadeau…':!data?'Chargement du calendrier…'
        :data.phase==='ended'?'La période de récupération est terminée.'
        :!entry.unlocked?`Cette case s’ouvre le ${date} à minuit, heure de Paris.`
        :'Connecte-toi pour récupérer ce cadeau.'}</p>
       {!data?.connected&&entry.unlocked&&account.ready&&<a className="advent-primary" href="/compte">Se connecter</a>}
      </>
     )}
     {error&&<div className="advent-error" role="alert">{error}<button type="button" onClick={()=>entry.unlocked&&data?.connected?void open(selected):setRefresh(n=>n+1)}>Réessayer</button></div>}
    </aside>
   </AdventGiftDialog>}
  </main>
 );
}
