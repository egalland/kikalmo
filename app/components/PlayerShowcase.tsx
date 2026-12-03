'use client';

import {useEffect,useRef,useState} from 'react';
import {ChevronDown,Copy,Gamepad2,LockKeyhole,Medal,Settings2,Sparkles,WholeWord} from 'lucide-react';
import {BADGES,TIERS,type Badge,type BadgeId,type BadgeProgress,type ProfileVisibility} from '../../lib/player-badges';
import {dailyFinalDuration} from '../../lib/daily-ranking';
import {PROFILE_KEY,parseProfile} from '../../lib/profile';
import type {Showcase,ShowcaseSettings} from '../../lib/player-showcase';
import {THEMES} from '../../lib/themes';
import Avatar from './Avatar';

// Row-major positions in the four-column knitted illustration atlas.
const badgeSprite:Record<BadgeId,number>={
 habitue:0,chasseur:1,salons:2,cinema:3,'sans-pause':4,quiz:5,'sans-faute':6,'rendez-vous':7,
 'chaque-jour':8,podium:9,'premiere-marche':10,avent:11,alpha:12,beta:13,
};
const modes=[{id:'words',name:'Kikalmo',Icon:WholeWord},{id:'quiz',name:'Quiz',Icon:Gamepad2},{id:'daily',name:'Mot du jour',Icon:Sparkles}] as const;
const dateFormat=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Paris'});
const numberFormat=new Intl.NumberFormat('fr-FR');
const themeName=(id:string)=>THEMES.find(theme=>theme.id===id)?.label??id;
const visibilityLabels={private:'Moi seul',friends:'Mes amis',public:'Tout le monde'};

function localCharacter(){
 try {return parseProfile(localStorage.getItem(PROFILE_KEY));}
 catch {return null;}
}

function MedalPatch({badge,tier}:{badge:Badge;tier:number}){
 const special=badge.id==='alpha'||badge.id==='beta';
 const index=badgeSprite[badge.id];
 const backgroundPosition=`${(index%4)*100/3}% ${Math.floor(index/4)*100/3}%`;
 return <span className="badge-patch" data-tier={special?undefined:tier} data-locked={tier===0} aria-hidden="true">
  <span className="badge-wool-art" style={{backgroundPosition}}/>
  {!special&&<i>{[1,2,3,4].map(level=><span key={level} data-earned={level<=tier}/>)}</i>}
 </span>;
}

function BadgeCard({badge,progress,own,pinned,onPin,disabled}:{badge:Badge;progress:BadgeProgress;own:boolean;pinned:boolean;onPin:()=>void;disabled:boolean}){
 const limited=badge.levels.length===1;
 const {tier,value}=progress;
 const next=badge.levels[tier];
 const label=tier?(limited?'Écusson historique':TIERS[tier-1]):'À débloquer';
 return <article className="badge-card" data-earned={tier>0}>
  <MedalPatch badge={badge} tier={tier}/>
  <div className="badge-card-copy"><h3>{badge.title}</h3><span>{label}</span></div>
  <details>
   <summary>Critères <ChevronDown size={14} aria-hidden="true"/></summary>
   <p>{badge.goal}</p>
   {!limited&&<ol className="badge-milestones" aria-label="Paliers">
    {badge.levels.map((target,index)=><li data-earned={index<tier} key={target}><span>{TIERS[index]}</span><b>{numberFormat.format(target)}</b></li>)}
   </ol>}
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
 const pinIds=settings.pins;
 const featured=(pinIds.length?pinIds:unlocked.slice().sort((a,b)=>Number(b.id==='alpha'||b.id==='beta')-Number(a.id==='alpha'||a.id==='beta')||b.tier-a.tier).slice(0,3).map(b=>b.id))
  .flatMap(id=>{const progress=unlocked.find(b=>b.id===id),badge=BADGES.find(b=>b.id===id);return progress&&badge?[{badge,progress}]:[];});
 const categories=['Tous','Kikalmo','Quiz','Mot du jour','Événements'];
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
  <section className="showcase-card showcase-collection" ref={collection}>
   <div className="showcase-collection-head"><h2><Medal size={22} aria-hidden="true"/> Collection d’écussons</h2>{data.own&&<span>{pinIds.length}/3 épinglés</span>}</div>
   <div className="showcase-filters" role="group" aria-label="Catégorie d’écussons">
    {categories.map(name=><button type="button" key={name} onClick={()=>setCategory(name)} aria-pressed={name===category}>{name}</button>)}
   </div>
   <div className="showcase-badges">
    {data.badges.flatMap(progress=>{
     const badge=BADGES.find(item=>item.id===progress.id);
     return badge&&(category==='Tous'||badge.category===category)?[<BadgeCard key={badge.id} badge={badge} progress={progress} own={data.own&&!compact} pinned={pinIds.includes(badge.id)} onPin={()=>pin(badge.id)} disabled={working||pinIds.length>=3}/>]:[];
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
   setData(local?{...body,name:local.name,avatar:local.avatar}:body);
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

