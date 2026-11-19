'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Gift,Sparkles,Check,Lock,RefreshCw} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import AdventFresco,{type AdventDay} from '../components/AdventFresco';
import {GIFT_REVEAL_MS} from '../components/WoolGiftReveal';
import AdventGiftDialog from '../components/AdventGiftDialog';
import {CurrencyAmount} from '../components/Currency';
import Avatar from '../components/Avatar';
import {previewItem} from '../../lib/profile';
import WalletBalance from '../components/WalletBalance';
import './advent.css';
import {ADVENT_DUPLICATE_COINS} from '../../lib/advent';
type Calendar={year:number;phase:'preview'|'active'|'ended';serverNow:number;connected:boolean;days:AdventDay[]};
type Reward={room:number;daily:number;items:{id:number;name:string}[];duplicateSkin:boolean};
const emptyDays=Array.from({length:24},(_,i)=>({day:i+1,claimed:false,unlocked:false}));
export default function Advent(){
 const account=useAccount(),[data,setData]=useState<Calendar|null>(null),[selected,setSelected]=useState(1),[openingDay,setOpeningDay]=useState<number|null>(null),[showCard,setShowCard]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reward,setReward]=useState<{day:number;value:Reward;already:boolean}|null>(null),[refresh,setRefresh]=useState(0),generation=useRef(0),calendarRequest=useRef(0),actionLock=useRef(false),initialized=useRef(false);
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
   setReward({day,value:body.reward,already:body.already});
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
 return <main className="advent-page"><header className="advent-header"><a href="/" className="advent-back"><ArrowLeft size={17}/> Kikalmo</a><span className="advent-edition">NOËL · 2026</span><WalletBalance/></header>
 <section className="advent-intro"><p className="advent-eyebrow">LE GRAND NOËL DE KIKALMO</p><h1>Un Noël tout doux.<br/><em>24 surprises à découvrir.</em></h1><p>Retrouve les personnages au coin du feu.<br/>Dans la grande fresque, un nouveau numéro dévoile son cadeau chaque jour.</p><div className="advent-pills"><span><Gift size={14}/> Pièces & étoiles</span><span><Sparkles size={14}/> Cosmétiques de Noël</span></div></section>
 <section className="advent-experience" aria-label="Calendrier de l’avent"><div className="advent-scene-wrap"><div className="advent-scene-top"><span>LE CHALET DES PETITES MERVEILLES</span><span>1 — 24 DÉCEMBRE</span></div><AdventFresco days={days} selected={selected} onSelect={select} openingDay={openingDay} revealReward={reward?.value}/><div className="advent-scene-caption"><span>✦ Touche un numéro dans la fresque</span><span>{count} / 24 cadeaux ouverts</span></div></div>
 {error&&!showCard&&<div className="advent-error" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Réessayer</button></div>}
 {reward&&!showCard&&<div className="fresco-result-note" role="status"><span>La case {reward.day} est ouverte dans la fresque. Ton cadeau est enregistré.</span><button type="button" onClick={()=>{setSelected(reward.day);setShowCard(true);}}>Voir mon cadeau</button></div>}<div className="advent-day-toolbar"><span>{count} / 24 cadeaux découverts · {data?.phase==='preview'?'Première ouverture le 1er décembre':data?.phase==='ended'?'Les fêtes sont terminées':'Un peu de magie chaque jour'}</span><button className="advent-primary" disabled={busy} onClick={()=>select(selected)}><Gift size={17}/> {entry.claimed?'Revoir ce cadeau':'Découvrir le cadeau '+selected}</button></div>{showCard&&<AdventGiftDialog onClose={()=>setShowCard(false)} locked={busy}><aside className={'advent-card'+(visibleReward?' revealed':'')} aria-live="polite"><p className="advent-eyebrow">{visibleReward?'LA SURPRISE DU JOUR':'UNE PETITE PORTE, UN GRAND SOURIRE'}</p><div className="advent-day-number">{String(selected).padStart(2,'0')}<small>décembre</small></div>
 {visibleReward?<><h2>{visibleReward.already?'Ton cadeau est bien au chaud.':'C’est pour toi !'}</h2><div className="advent-reward">{visibleReward.value.room>0&&<CurrencyAmount amount={visibleReward.value.room} currency="room"/>}{visibleReward.value.daily>0&&<CurrencyAmount amount={visibleReward.value.daily} currency="daily"/>}{visibleReward.value.items.map(item=><div className="advent-skin" key={item.id}>{account.profile&&<Avatar value={previewItem(account.profile.avatar,item.id)} animated={false}/>}<strong>{item.name}</strong></div>)}</div><p>{visibleReward.value.duplicateSkin?`Tu possédais déjà ce cosmétique : il a été remplacé par ${ADVENT_DUPLICATE_COINS} pièces.`:'Le cadeau est enregistré sur ton compte.'}</p><a className="advent-primary" href="/?character">Voir mon vestiaire <Sparkles size={16}/></a></>:
 <><h2>{!data?'Le village se prépare…':entry.claimed?'Une surprise déjà adoptée.':entry.unlocked?'Ta surprise t’attend.':data.phase==='ended'?'Les fêtes sont terminées.':'Chut… encore un peu de patience.'}</h2><p>{!data?'Chargement de tes portes et de tes cadeaux.':data.phase==='preview'?'Rendez-vous le 1er décembre pour ouvrir la première porte. Tu peux déjà explorer la fresque.':data.phase==='ended'?'Les cadeaux déjà récupérés restent dans ta collection.':entry.claimed?'Cette porte est ouverte. Tu peux revoir son cadeau sans le recevoir une seconde fois.':!entry.unlocked?`Ce cadeau sera disponible le ${selected} décembre, à minuit, heure de Paris.`:'Pièces de laine, étoiles ou cosmétique : ouvre le paquet pour le découvrir.'}</p>
 {!data?.connected&&account.ready&&<div className="advent-account"><p>Les cadeaux suivent ton compte Kikalmo sur tous tes appareils.</p><a href="/compte">Connecter ou créer mon compte</a></div>}
 <button className="advent-primary" disabled={!data?.connected||(!entry.unlocked&&!entry.claimed)||busy} onClick={()=>void open(selected)}>{busy?<><RefreshCw size={18} className="advent-spin"/> {entry.claimed?'Chargement…':'Ouverture…'}</>:entry.claimed?<><Check size={18}/> Revoir mon cadeau</>:entry.unlocked?<><Gift size={18}/> Ouvrir le cadeau</>:<><Lock size={17}/> {data?.phase==='ended'?'Calendrier terminé':`Le ${selected} décembre`}</>}</button></>}
 {error&&<div className="advent-error" role="alert">{error}<button type="button" onClick={()=>setRefresh(n=>n+1)}>Réessayer</button></div>}
 <div className="advent-progress"><div><i style={{width:`${count/24*100}%`}}/></div><small>{count} petites merveilles découvertes</small></div></aside></AdventGiftDialog>}</section>
 <details className="advent-days" aria-label="Choisir une case"><summary>Les 24 jours · accès rapide</summary><div className="advent-section-title"><div><p className="advent-eyebrow">LE FIL DE DÉCEMBRE</p><h2>Retrouve les 24 cadeaux.</h2></div><p>Les cases passées restent récupérables<br/>jusqu’au 31 décembre inclus.</p></div><div className="advent-day-grid">{days.map(d=><button type="button" key={d.day} onClick={()=>select(d.day)} disabled={busy} aria-pressed={selected===d.day} className={d.claimed?'claimed':d.unlocked?'available':'locked'} aria-label={`${d.day} décembre · ${d.claimed?'cadeau récupéré':d.unlocked?'disponible':'verrouillé'}`}><span>{String(d.day).padStart(2,'0')}</span>{d.claimed?<Check size={15}/>:d.unlocked?<Gift size={15}/>:<Lock size={12}/>}</button>)}</div></details>
 <section className="advent-footnotes"><p><strong>Un cadeau, pour de bon.</strong> Chaque case est attribuée une seule fois par compte. Un cosmétique déjà possédé devient {ADVENT_DUPLICATE_COINS} pièces.</p><p><strong>Décembre sans pression.</strong> Aucun achat nécessaire. Les jours oubliés se rattrapent. Les étoiles du calendrier ne changent pas les scores du mot du jour.</p><a href="/">← Retour aux salons et au mot du jour</a></section></main>;
}
