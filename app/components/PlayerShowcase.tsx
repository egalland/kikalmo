'use client';

import {useEffect,useRef,useState} from 'react';
import {ChevronDown,Copy,Gamepad2,LockKeyhole,Medal,Settings2,Sparkles,WholeWord} from 'lucide-react';
import {BADGES,TIERS,badgeReward,longDailyBadgeArt,type Badge,type BadgeCurrency,type BadgeId,type BadgeProgress,type ProfileVisibility} from '../../lib/player-badges';
import {dailyFinalDuration} from '../../lib/daily-ranking';
import {PROFILE_KEY,parseProfile} from '../../lib/profile';
import type {Showcase,ShowcaseSettings} from '../../lib/player-showcase';
import {THEMES} from '../../lib/themes';
import Avatar from './Avatar';
import {CurrencyIcon} from './Currency';

// Row-major positions in the four-column knitted illustration atlas.
const badgeSprite:Partial<Record<BadgeId,number>>={
 habitue:0,chasseur:1,salons:2,cinema:3,'sans-pause':4,quiz:5,'sans-faute':6,'rendez-vous':7,
 'chaque-jour':8,podium:9,'premiere-marche':10,avent:11,alpha:12,beta:13,
};
const modes=[{id:'words',name:'Kikalmo',Icon:WholeWord},{id:'quiz',name:'Quiz',Icon:Gamepad2},{id:'daily',name:'Mot du jour',Icon:Sparkles}] as const;
const dateFormat=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Paris'});
const numberFormat=new Intl.NumberFormat('fr-FR');
const themeName=(id:string)=>THEMES.find(theme=>theme.id===id)?.label??id;
const specialBadges=new Set<BadgeId>(BADGES.filter(badge=>badge.levels.length===1).map(badge=>badge.id));
const visibilityLabels={private:'Moi seul',friends:'Mes amis',public:'Tout le monde'};

function localCharacter(){
 try {return parseProfile(localStorage.getItem(PROFILE_KEY));}
 catch {return null;}
}

const atlasPosition=(index:number)=>`${(index%4)*100/3}% ${Math.floor(index/4)*100/3}%`;

function MedalPatch({badge,tier}:{badge:Badge;tier:number}){
 const special=badge.levels.length===1;
 const longRow=longDailyBadgeArt[badge.id as keyof typeof longDailyBadgeArt];
 const isLong=longRow!==undefined;
 const roomArt=badge.category==='Salons'?badge.art:null;
 const art=roomArt!==null?'room':badge.id==='j-etais-la-avant'?'trex':isLong?'daily-long':undefined;
 const index=roomArt??(isLong?(tier?longRow*4+(tier-1):12+longRow):badgeSprite[badge.id]??0);
 return <span className="badge-patch" data-tier={special?undefined:tier} data-art={art} data-locked={tier===0} aria-hidden="true">
  {roomArt!==null&&tier>0&&<span className="badge-room-frame" style={{backgroundPosition:atlasPosition(11+tier)}}/>}
  <span className="badge-wool-art" style={{backgroundPosition:atlasPosition(index)}}/>
  {!special&&<i>{[1,2,3,4].map(level=><span key={level} data-earned={level<=tier}/>)}</i>}
 </span>;
}

function BadgeReward({currency,amount}:{currency:BadgeCurrency;amount:number}){
 return <span className="badge-reward-label" title={currency==='daily'?'Étoiles de laine':'Pièces de laine'}>
  <CurrencyIcon currency={currency}/><span>+{numberFormat.format(amount)}</span>
  <span className="badge-reward-unit">{currency==='daily'?' étoiles de laine':' pièces de laine'}</span>
 </span>;
}

function BadgeRooms({badge,roomsSolved}:{badge:Badge;roomsSolved:string[]|undefined}){
 if(badge.id==='salons'){
  const rooms=THEMES.filter(theme=>!theme.id.startsWith('quiz-')&&!roomsSolved?.includes(theme.id));
  if(!rooms.length) return null;
  return <div className="badge-rooms">
   <strong>{roomsSolved?'Salons à découvrir':'Salons Kikalmo'}</strong>
   <div>{rooms.map(room=><a key={room.id} href={'/?room='+room.id} aria-label={'Rejoindre '+room.label}>{room.label}</a>)}</div>
  </div>;
 }
 if(badge.category==='Salons') return <div className="badge-rooms"><a href={'/?room='+badge.id}>Rejoindre {themeName(badge.id)}</a></div>;
 if(badge.category==='Kikalmo') return <div className="badge-rooms"><a href="/#room-directory-title">Choisir un salon Kikalmo</a></div>;
 if(badge.category==='Quiz') return <div className="badge-rooms"><a href="/quiz#room-directory-title">Choisir un salon Quiz</a></div>;
 if(badge.category==='Mot du jour') return <div className="badge-rooms"><a href="/#mot-du-jour">Accéder au Mot du jour</a></div>;
 if(badge.id==='avent') return <div className="badge-rooms"><a href="/avent">Ouvrir le calendrier</a></div>;
 return null;
}

function BadgeCard({badge,progress,own,pinned,onPin,disabled,roomsSolved}:{badge:Badge;progress:BadgeProgress;own:boolean;pinned:boolean;onPin:()=>void;disabled:boolean;roomsSolved?:string[]}){
 const limited=badge.levels.length===1;
 const {tier,value}=progress;
 const next=badge.levels[tier];
 const label=tier?(limited?'Écusson historique':TIERS[tier-1]):'À débloquer';
 return <article className="badge-card" data-earned={tier>0}>
  <MedalPatch badge={badge} tier={tier}/>
  <div className="badge-card-copy"><h3>{badge.title}</h3><span>{label}</span></div>
  <details>
   <summary>Critères et récompenses <ChevronDown size={14} aria-hidden="true"/></summary>
   <p>{badge.category==='Salons'?'Bonnes réponses dans le salon '+themeName(badge.id):badge.goal}</p>
   <ol className="badge-milestones" aria-label="Paliers et récompenses">
    {badge.levels.map((target,index)=><li data-earned={index<tier} aria-current={index+1===tier?true:undefined} key={target}>
     <span>{limited?'Récompense':TIERS[index]}</span>{!limited&&<b>{numberFormat.format(target)}</b>}<BadgeReward {...badgeReward(badge,index+1)}/>
    </li>)}
   </ol>
   <BadgeRooms badge={badge} roomsSolved={roomsSolved}/>
  </details>
  {own&&(!limited||tier>0)&&<div className="badge-progress">
   {next&&!limited?<><progress max={next} value={value} aria-label={'Progression · '+badge.title}/><small>{numberFormat.format(value)} / {numberFormat.format(next)}</small></>:<small>{limited?'Obtenu':'Palier maximal'}</small>}
  </div>}
  {own&&tier>0&&<button type="button" className="showcase-pin" aria-pressed={pinned} disabled={disabled&&!pinned} onClick={onPin}>{pinned?'Épinglé':'Épingler'}</button>}
 </article>;
}

function ShowcaseContent({data,compact,onSave}:{data:Showcase;compact:boolean;onSave:(settings:ShowcaseSettings)=>Promise<void>}){
 const [mode,setMode]=useState<typeof modes[number]['id']>('words');
 const [working,setWorking]=useState(false),[notice,setNotice]=useState(''),[failure,setFailure]=useState('');
 const [settings,setSettings]=useState(data.settings);
 const [category,setCategory]=useState<string>('Tous');
 const collection=useRef<HTMLElement>(null);
 const unlocked=data.badges.filter(b=>b.tier>0);
 useEffect(()=>{
  if(!compact&&location.hash==='#ecussons') collection.current?.scrollIntoView();
 },[compact]);
 const pinIds=settings.pins;
 const featured=(pinIds.length?pinIds:unlocked.slice().sort((a,b)=>Number(specialBadges.has(b.id))-Number(specialBadges.has(a.id))||b.tier-a.tier).slice(0,3).map(b=>b.id))
  .flatMap(id=>{const progress=unlocked.find(b=>b.id===id),badge=BADGES.find(b=>b.id===id);return progress&&badge?[{badge,progress}]:[];});
 const categories=['Tous','Kikalmo','Salons','Quiz','Mot du jour','Événements'];
 const metrics=mode==='daily'?
  [{label:'Mots résolus',value:data.daily.solved},{label:'Podiums',value:data.daily.podiums},{label:'Meilleur chrono',value:data.daily.bestMs===null?'—':dailyFinalDuration(data.daily.bestMs)},{label:'Record de jours d’affilée',value:data.daily.streak}]:
  [{label:'Parties terminées',value:data[mode].games},{label:mode==='quiz'?'Taux de réussite':'Bonnes réponses',value:mode==='quiz'?(data.quiz.rounds?Math.min(100,Math.round(100*data.quiz.correct/data.quiz.rounds))+' %':'—'):data.words.correct},
   {label:'Victoires',value:data[mode].wins},{label:mode==='quiz'?'Meilleure série':'Meilleur salon',value:mode==='quiz'?data.quiz.streak:data.words.bestRoom?themeName(data.words.bestRoom):'—'}];
 async function save(next:ShowcaseSettings){
  setWorking(true);setFailure('');setNotice('');
  try {await onSave(next);setSettings(next);setNotice('Profil enregistré.');}
  catch(error){setFailure(error instanceof Error?error.message:'Impossible d’enregistrer le profil.');}
  finally{setWorking(false);}
 }
 function pin(id:BadgeId){
  const pins=pinIds.includes(id)?pinIds.filter(value=>value!==id):[...pinIds,id];
  void save({...data.settings,pins});
 }
 return <div className="showcase-content">
  <header className="showcase-hero">
   <div className="showcase-face"><Avatar value={data.avatar} animated={false}/></div>
   <div className="showcase-person"><h1>{data.name}</h1><p>{unlocked.length} écusson{unlocked.length!==1?'s':''} obtenu{unlocked.length!==1?'s':''}</p></div>
   {featured.length>0&&<div className="showcase-featured">
    {featured.map(({badge,progress})=><button key={badge.id} type="button" onClick={()=>{setCategory(badge.category);collection.current?.scrollIntoView({block:'start'});}}>
     <MedalPatch badge={badge} tier={progress.tier}/><span>{badge.title}{badge.levels.length>1&&<small>{TIERS[progress.tier-1]}</small>}</span>
    </button>)}
   </div>}
  </header>
  {data.own&&!compact&&<details className="showcase-settings">
   <summary><Settings2 size={17} aria-hidden="true"/> Visibilité du profil <small>{visibilityLabels[data.settings.visibility]}</small><ChevronDown size={16} aria-hidden="true"/></summary>
   <form onSubmit={e=>{e.preventDefault();void save(settings);}}>
    <label>Qui peut voir mon profil ?<select value={settings.visibility} onChange={e=>setSettings({...settings,visibility:e.target.value as ProfileVisibility})}>
     {Object.entries(visibilityLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select></label>
    <label className="showcase-toggle"><input type="checkbox" checked={settings.history} onChange={e=>setSettings({...settings,history:e.target.checked})}/> Afficher mes 5 dernières parties</label>
    <div className="showcase-actions"><button type="submit" className="showcase-primary" disabled={working}>Enregistrer</button>
     {data.slug&&data.settings.visibility!=='private'&&<button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL('/profil?id='+data.slug,location.origin).href);setNotice('Lien copié.');}catch{setFailure('La copie du lien est indisponible.');}}}><Copy size={16} aria-hidden="true"/> Copier le lien</button>}
    </div>
   </form>
  </details>}
  {(failure||notice)&&<p className="showcase-notice" role={failure?'alert':'status'}>{failure||notice}</p>}
  <div className="showcase-sections">
   <section className="showcase-card showcase-stats">
    <h2>Statistiques</h2>
    <div className="showcase-modes" role="group" aria-label="Mode de jeu">
     {modes.map(({id,name,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={16} aria-hidden="true"/>{name}</button>)}
    </div>
    <dl>{metrics.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{typeof value==='number'?numberFormat.format(value):value}</dd></div>)}</dl>
   </section>
   {data.matches&&<section className="showcase-card showcase-recent">
    <h2>Dernières parties</h2>
    {data.matches.length?<ol>{data.matches.map((match,index)=><li key={match.room+'-'+match.endedAt+'-'+index}>
     <details>
      <summary><span className="showcase-match-icon">{match.room.startsWith('quiz-')?<Gamepad2 size={19}/>:<WholeWord size={19}/>}</span>
       <span><strong>{themeName(match.room)}</strong><small>{match.room.startsWith('quiz-')?'Quiz':'Kikalmo'} · {dateFormat.format(match.endedAt)}</small></span>
       <span className="showcase-match-score">{numberFormat.format(match.score)} pts{match.rank!==null&&<small>Place {match.rank}</small>}</span><ChevronDown size={15} aria-hidden="true"/>
      </summary>
      <p>{match.solved} bonne{match.solved!==1?'s':''} réponse{match.solved!==1?'s':''} sur {match.rounds} manche{match.rounds!==1?'s':''} jouée{match.rounds!==1?'s':''}.</p>
     </details>
    </li>)}</ol>:<p className="showcase-empty">{data.own?'Tes résultats apparaîtront ici après ta première partie terminée.':'Aucune partie récente.'}</p>}
    {data.own&&!compact&&<a href="/statistiques?vue=parties">Tout mon historique</a>}
   </section>}
  </div>
  <section id={compact?undefined:'ecussons'} className="showcase-card showcase-collection" ref={collection}>
   <div className="showcase-collection-head"><h2><Medal size={22} aria-hidden="true"/> Collection d’écussons</h2>{data.own&&<span>{pinIds.length}/3 épinglés</span>}</div>
   <div className="showcase-filters" role="group" aria-label="Catégorie d’écussons">
    {categories.map(name=><button type="button" key={name} onClick={()=>setCategory(name)} aria-pressed={name===category}>{name}</button>)}
   </div>
   <div className="showcase-badges">
    {data.badges.flatMap(progress=>{
     const badge=BADGES.find(item=>item.id===progress.id);
     return badge&&(category==='Tous'||badge.category===category)?[<BadgeCard key={badge.id} badge={badge} progress={progress} roomsSolved={data.roomsSolved} own={data.own&&!compact} pinned={pinIds.includes(badge.id)} onPin={()=>pin(badge.id)} disabled={working||pinIds.length>=3}/>]:[];
    })}
   </div>
   {!data.badges.some(b=>category==='Tous'||BADGES.find(item=>item.id===b.id)?.category===category)&&<p className="showcase-empty">Aucun écusson obtenu dans cette collection.</p>}
  </section>
 </div>;
}

export default function PlayerShowcase({query='',compact=false}:{query?:string;compact?:boolean}){
 const [data,setData]=useState<Showcase|null>(null),[error,setError]=useState(''),[attempt,setAttempt]=useState(0);
 const retry=()=>{setError('');setData(null);setAttempt(value=>value+1);};
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/profil'+query,{cache:'no-store',signal:controller.signal}).then(async response=>{
   const body=await response.json() as Showcase&{error?:string};
   if (!response.ok) throw new Error(body.error??'Profil indisponible.');
   const local=body.own&&!body.slug&&body.name==='Mon profil'?localCharacter():null;
   if(controller.signal.aborted) return;
   setData(local?{...body,name:local.name,avatar:local.avatar}:body);
   if(body.own) window.dispatchEvent(new Event('kikalmo-notifications-changed'));
  }).catch(reason=>{if (!controller.signal.aborted) setError(reason instanceof Error?reason.message:'Profil indisponible.');});
  return ()=>controller.abort();
 },[query,attempt]);
 async function save(settings:ShowcaseSettings){
  const character=localCharacter();
  const result=await fetch('/api/profil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...settings,character})});
  const body=await result.json() as Pick<Showcase,'slug'|'settings'|'name'|'avatar'>&{error?:string};
  if (!result.ok) throw new Error(body.error??'Enregistrement indisponible.');
  setData(prior=>prior?{...prior,...body}:prior);
 }
 if (error) return <section className="showcase-card showcase-status"><LockKeyhole size={23} aria-hidden="true"/><p>{error}</p><button type="button" onClick={retry}>Réessayer</button>{!compact&&<a href="/">Les salons</a>}</section>;
 if (!data) return <p className="showcase-status" role="status">Chargement du profil…</p>;
 return <>{data.incomplete&&<p className="showcase-sync-note" role="status">Certains résultats sont momentanément indisponibles. <button type="button" onClick={retry}>Actualiser</button></p>}<ShowcaseContent compact={compact} data={data} onSave={save}/></>;
}

