'use client';

import Link from 'next/link';
import {useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Check,ChevronDown,ChevronRight,Copy,Gamepad2,LockKeyhole,Medal,Pin,Plus,Sparkles,Timer,Trophy,WholeWord,X} from 'lucide-react';
import {BADGES,TIERS,badgeReward,longDailyBadgeArt,type Badge,type BadgeCurrency,type BadgeId,type BadgeProgress} from '../../lib/player-badges';
import {BADGE_COSTUMES} from '../../lib/cosmetics';
import {dailyFinalDuration} from '../../lib/daily-ranking';
import {PROFILE_KEY,parseProfile,previewItem} from '../../lib/profile';
import type {BadgeSlots,Showcase} from '../../lib/player-showcase';
import {THEMES,isChristmasRoom} from '../../lib/themes';
import Avatar from './Avatar';
import {CurrencyIcon} from './Currency';
import QuizWoolArt from './QuizWoolArt';

// Row-major positions in the four-column knitted illustration atlas.
const badgeSprite:Partial<Record<BadgeId,number>>={
 habitue:0,chasseur:1,salons:2,cinema:3,'sans-pause':4,'rendez-vous':7,
 'chaque-jour':8,podium:9,'premiere-marche':10,avent:11,alpha:12,beta:13,
};
const modes=[{id:'words',name:'Kikalmo',Icon:WholeWord},{id:'quiz',name:'Quiz',Icon:Gamepad2},{id:'daily',name:'Mot du jour',Icon:Sparkles}] as const;
const dateFormat=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Paris'});
const numberFormat=new Intl.NumberFormat('fr-FR');
const themeName=(id:string)=>THEMES.find(theme=>theme.id===id)?.label??id;
const specialBadges=new Set<BadgeId>(BADGES.filter(badge=>badge.levels.length===1).map(badge=>badge.id));
const collectionMotifs:Partial<Record<BadgeId,string>>={
 'collection-ecussons':'/branding/textile/badge-collectionneur.webp',
 'grand-vestiaire':'/branding/textile/badge-grand-vestiaire.webp',
};

const points=(score:number|null)=>score==null?'—':numberFormat.format(score)+' pts';
const accuracy=({rounds,correct}:{rounds:number;correct:number})=>rounds?Math.min(100,Math.round(100*correct/rounds))+' %':'—';

function localCharacter(){
 try {return parseProfile(localStorage.getItem(PROFILE_KEY));}
 catch {return null;}
}

const atlasPosition=(index:number)=>`${(index%4)*100/3}% ${Math.floor(index/4)*100/3}%`;

// Shade the yarn itself, keeping its stitch relief and transparent silhouette.
const badgeDyes = {
 bronze: ['29150e','542a1c','985737','c5825f','e3b58a','fff4d8'],
 silver: ['151c2a','304057','546782','7f92ab','bec9d5','f5f4ed'],
 gold: ['322008','624008','a37012','d5a840','f3d37a','fff6d8'],
 platinum: ['24162d','463053','775390','a183bb','d0bbe5','faf2fc'],
 diamond: ['06273b','10516a','137f9c','51b9cf','a2e3ed','effdff'],
} as const;
const channelRamp=(palette:readonly string[],offset:number)=>palette
 .map(color=>(parseInt(color.slice(offset,offset+2),16)/255).toFixed(3)).join(' ');
const yarnLuminance='.2126 .7152 .0722 0 0';

function MedalPatch({badge,tier,showMilestones=true}:{badge:Badge;tier:number;showMilestones?:boolean}){
 const special=badge.levels.length===1;
 const longRow=longDailyBadgeArt[badge.id as keyof typeof longDailyBadgeArt];
 const isLong=longRow!==undefined;
 // Diamond dyes the existing fourth frame, keeping the same motif and atlas coordinates.
 const frame=Math.min(tier,4);
 const roomArt='art' in badge?badge.art:null;
 const quiz=badge.category==='Quiz'||badge.id==='quiz-noel';
 const christmasArt=isChristmasRoom(badge.id)||badge.id==='collection-noel'||badge.id==='vestiaire-noel';
 const artwork=christmasArt?`/branding/noel/${badge.id}.webp`:collectionMotifs[badge.id];
 const egg=badge.id==='oeuf-365';
 const art=quiz?'quiz':artwork?'custom-motif':egg?'egg':roomArt!==null?'room':badge.id==='j-etais-la-avant'?'trex':isLong?'daily-long':undefined;
 const index=roomArt??(isLong?(frame?longRow*4+(frame-1):12+longRow):badgeSprite[badge.id]??0);
 return <span className="badge-patch" data-tier={special?undefined:tier} data-art={art} data-locked={tier===0} aria-hidden="true">
  {quiz||artwork?<span className="badge-quiz-art">
   {artwork?<img src={artwork} alt="" width={192} height={192} loading="lazy" decoding="async"/>:<QuizWoolArt id={badge.id}/>}
   {quiz&&<span className="badge-quiz-label">Quiz</span>}
  </span>:
   <span className="badge-wool-art" style={{backgroundPosition:atlasPosition(index)}}/>}
  {!special&&showMilestones&&<i>{badge.levels.map((target,index)=><span key={target} data-earned={index<tier}/>)}</i>}
 </span>;
}

function BadgeReward({currency,amount}:{currency:BadgeCurrency;amount:number}){
 return <span className="badge-reward-label" title={currency==='daily'?'Étoiles de laine':'Pièces de laine'}>
  <CurrencyIcon currency={currency}/><span>+{numberFormat.format(amount)}</span>
  <span className="badge-reward-unit">{currency==='daily'?' étoiles de laine':' pièces de laine'}</span>
 </span>;
}

function BadgeRooms({badge,roomsSolved,mastery}:{badge:Badge;roomsSolved:string[]|undefined;mastery:boolean}){
 if(badge.id==='salons'){
  const rooms=THEMES.filter(theme=>!theme.id.startsWith('quiz-')&&!isChristmasRoom(theme.id)&&!roomsSolved?.includes(theme.id));
  if(!rooms.length) return null;
  return <div className="badge-rooms">
   <strong>{mastery?'Salons à compléter':roomsSolved?'Salons à découvrir':'Salons Kikalmo'}</strong>
   <div>{rooms.map(room=><a key={room.id} href={'/?room='+room.id} aria-label={'Rejoindre '+room.label}>{room.label}</a>)}</div>
  </div>;
 }
 if(badge.category==='Salons') return <div className="badge-rooms"><a href={'/?room='+badge.id}>Rejoindre {themeName(badge.id)}</a></div>;
 if(badge.category==='Kikalmo') return <div className="badge-rooms"><Link href="/#room-directory-title">Choisir un salon Kikalmo</Link></div>;
 if(isChristmasRoom(badge.id))return <div className="badge-rooms"><a href={(badge.id==='quiz-noel'?'/quiz':'/')+'?room='+badge.id}>Salon Noël · {badge.id==='quiz-noel'?'Quiz':'Kikalmo'}</a></div>;
 if(badge.id.startsWith('quiz-')) return <div className="badge-rooms"><a href={'/quiz?room='+badge.id}>Jouer au quiz {themeName(badge.id)}</a></div>;
 if(badge.category==='Quiz') return <div className="badge-rooms"><Link href="/quiz#room-directory-title">Choisir un salon Quiz</Link></div>;
 if(badge.category==='Mot du jour') return <div className="badge-rooms"><Link href="/#mot-du-jour">Accéder au Mot du jour</Link></div>;
 if(badge.id==='vestiaire-noel') return <div className="badge-rooms"><Link href="/boutique?collection=christmas">Voir les costumes de Noël</Link></div>;
 if(badge.id==='grand-vestiaire') return <div className="badge-rooms"><Link href="/boutique">Explorer la boutique</Link></div>;
 if(badge.id==='avent') return <div className="badge-rooms"><a href="/avent">Ouvrir le calendrier</a></div>;
 return null;
}

function badgeLabel(badge:Badge,tier:number){
 if(!tier)return 'Non obtenu';
 if(badge.levels.length>1)return TIERS[tier-1];
 return badge.category==='Événements'?'Écusson historique':'Obtenu';
}

function BadgeProgressLine({badge,progress}:{badge:Badge;progress:BadgeProgress}){
 const next=badge.levels[progress.tier];
 const historical=badge.levels.length===1&&badge.category==='Événements';
 if(historical&&!progress.tier)return null;
 return <div className="badge-progress">
  {next?<><progress max={next} value={progress.value} aria-label={'Progression · '+badge.title}/><small>{numberFormat.format(progress.value)} / {numberFormat.format(next)}</small></>:<small>{badge.levels.length===1?'Obtenu':'Palier maximal'}</small>}
 </div>;
}

function BadgeCard({badge,progress,own,pinned,onOpen}:{badge:Badge;progress:BadgeProgress;own:boolean;pinned:boolean;onOpen:()=>void}){
 const tier=progress.tier;
 const label=badgeLabel(badge,tier);
 return <article className="badge-card" data-earned={tier>0} data-tier={tier}>
  <button type="button" className="badge-card-trigger" aria-haspopup="dialog"
   aria-label={`Détails de l’écusson ${badge.title} · ${label}${pinned?' · Épinglé':''}`} onClick={onOpen}>
   <MedalPatch badge={badge} tier={tier}/>
   {pinned&&<Pin className="badge-card-pin-mark" size={14} aria-hidden="true"/>}
   <span className="badge-card-copy"><strong>{badge.title}</strong><small>{label}</small></span>
   <ChevronRight className="badge-card-chevron" size={16} aria-hidden="true"/>
  </button>
  {own&&<BadgeProgressLine badge={badge} progress={progress}/>}
 </article>;
}

function BadgeDate({day}:{day:string}){
 return <time dateTime={day}>{dateFormat.format(new Date(day+'T12:00:00Z'))}</time>;
}

function BadgeDialog({labelId,children,onClose,busy=false}:{labelId:string;children:(close:()=>void)=>ReactNode;onClose:()=>void;busy?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null);
 const close=()=>{if(!busy)dialog.current?.close();};
 useLayoutEffect(()=>{
  if(dialog.current&&!dialog.current.open)dialog.current.showModal();
 },[]);
 return <dialog className="badge-detail-dialog" ref={dialog} onClose={onClose} onCancel={event=>{
  event.stopPropagation();
  if(busy)event.preventDefault();
 }} aria-labelledby={labelId} onClick={event=>{
   event.stopPropagation();
   if(event.target===event.currentTarget)close();
  }}>
  {children(close)}
 </dialog>;
}

function BadgeDetail({badge,progress,avatar,dates,own,roomsSolved,actions,onClose,busy}:{badge:Badge;progress:BadgeProgress;avatar:Showcase['avatar'];dates?:Array<string|null>;own:boolean;roomsSolved?:string[];actions?:ReactNode;onClose:()=>void;busy:boolean}){
 const title=useId();
 const {tier}=progress;
 const limited=badge.levels.length===1;
 const historical=limited&&badge.category==='Événements';
 const costumes=BADGE_COSTUMES.filter(costume=>costume.badge===badge.id);
 return <BadgeDialog labelId={title} onClose={onClose} busy={busy}>{close=>
  <div className="badge-detail-panel">
   <header className="badge-detail-header">
    <MedalPatch badge={badge} tier={tier}/>
    <div><p>{badge.category}</p><h2 id={title}>{badge.title}</h2><strong>{badgeLabel(badge,tier)}</strong>
     {dates?.[0]&&<small>Première obtention enregistrée le <BadgeDate day={dates[0]}/></small>}
    </div>
    <button type="button" className="badge-detail-close" autoFocus disabled={busy} aria-label="Fermer les détails" onClick={close}><X size={21}/></button>
   </header>
   <div className="badge-detail-body">
    {actions}
    <section>
     <h3>Comment l’obtenir</h3>
     <p>{badge.category==='Salons'?'Bonnes réponses dans le salon '+themeName(badge.id):badge.goal}</p>
     {badge.id==='salons'&&<p>Pour le Diamant, trouve 5 réponses dans chacun des 13 salons. Seules les 5 premières de chaque salon comptent pour ce palier.</p>}
     {own&&<BadgeProgressLine badge={badge} progress={progress}/>}
     <BadgeRooms badge={badge} roomsSolved={roomsSolved} mastery={own&&tier>=4}/>
    </section>
    <section>
     <h3>{limited?'Obtention et récompense':'Paliers et récompenses'}</h3>
     <ol className="badge-detail-milestones">
      {badge.levels.map((target,index)=>{
       const earned=index<tier, day=dates?.[index];
       return <li key={target} data-earned={earned} aria-current={index+1===tier?'step':undefined}>
        <span className="badge-detail-step-art" aria-hidden="true">
         <MedalPatch badge={badge} tier={index+1} showMilestones={false}/>
         <span className="badge-detail-step-icon">{earned?<Check size={11}/>:<LockKeyhole size={10}/>}</span>
        </span>
        <div><strong>{limited?'Écusson':TIERS[index]}</strong>
         {!historical&&<small>{badge.id==='salons'&&index===4?'Objectif · 13 × 5':'Objectif · '+numberFormat.format(target)}</small>}
         <small>{earned?(day?<>Enregistré le <BadgeDate day={day}/></>:'Obtenu · date indisponible'):'À débloquer'}</small>
        </div>
        <BadgeReward {...badgeReward(badge,index+1)}/>
        {costumes.filter(costume=>costume.tier===index+1).map(costume=><div key={costume.id} className="badge-detail-costume">
         <Avatar value={previewItem(avatar,costume.id)} animated={false}/>
         <span><small>Costume</small><strong>{costume.name}</strong></span>
        </div>)}
       </li>;
      })}
     </ol>
     {own&&costumes.some(costume=>costume.tier<=tier)&&<div className="badge-rooms"><a href="/?character">Voir mon vestiaire</a></div>}
    </section>
   </div>
  </div>
 }</BadgeDialog>;
}

function BadgePicker({badges,working,failure,onChoose,onClose}:{badges:Array<{badge:Badge;progress:BadgeProgress}>;working:boolean;failure:string;onChoose:(id:BadgeId)=>void;onClose:()=>void}){
 const title=useId();
 return <BadgeDialog labelId={title} onClose={onClose} busy={working}>{close=>
  <div className="badge-detail-panel">
   <header className="badge-detail-header badge-picker-header">
    <h2 id={title}>Choisir un écusson</h2>
    <button type="button" className="badge-detail-close" autoFocus disabled={working} aria-label="Fermer la sélection" onClick={close}><X size={21}/></button>
   </header>
   <div className="badge-detail-body" aria-busy={working}>
    {failure&&<p className="showcase-notice" role="alert">{failure}</p>}
    {badges.length?<ul className="badge-picker-list">
     {badges.map(({badge,progress})=><li key={badge.id}>
      <button type="button" disabled={working} onClick={()=>onChoose(badge.id)}>
       <MedalPatch badge={badge} tier={progress.tier} showMilestones={false}/>
       <span><strong>{badge.title}</strong><small>{badgeLabel(badge,progress.tier)}</small></span>
      </button>
     </li>)}
    </ul>:<p className="showcase-empty">Tes prochains écussons obtenus apparaîtront ici.</p>}
   </div>
  </div>
 }</BadgeDialog>;
}

function ShowcaseContent({data,compact,onSave}:{data:Showcase;compact:boolean;onSave:(pins:BadgeSlots)=>Promise<void>}){
 const [mode,setMode]=useState<typeof modes[number]['id']>('words');
 const [working,setWorking]=useState(false),[notice,setNotice]=useState(''),[failure,setFailure]=useState('');
 const [category,setCategory]=useState<string>('Tous');
 const [showAllBadges,setShowAllBadges]=useState(false);
 const [selectedBadge,setSelectedBadge]=useState<BadgeId|null>(null);
 const [pickerIndex,setPickerIndex]=useState<number|null>(null);
 const collection=useRef<HTMLElement>(null);
 const badgeListId=useId();
 const yarnId=useId();
 const unlocked=data.badges.filter(b=>b.tier>0);
 const progressByBadge=new Map(data.badges.map(progress=>[progress.id,progress]));
 const activeBadge=BADGES.find(badge=>badge.id===selectedBadge);
 const getProgress=(id:BadgeId)=>progressByBadge.get(id)??{id,tier:0,value:0};
 const masteredRooms=data.own?THEMES.filter(room=>!room.id.startsWith('quiz-')&&!isChristmasRoom(room.id)&&(data.badges.find(b=>b.id===room.id)?.value??0)>=5).map(room=>room.id):undefined;
 const visibleBadges=BADGES
  .filter(badge=>category==='Tous'||badge.category===category)
  .map(badge=>({badge,progress:getProgress(badge.id)}))
  .filter(({progress})=>showAllBadges||progress.tier>0);
 useEffect(()=>{
  if(!compact&&location.hash==='#ecussons') collection.current?.scrollIntoView();
 },[compact]);
 const pinIds=data.settings.pins;
 const pinCount=pinIds.filter(id=>id!==null).length;
 const canManagePins=data.own&&!compact;
 const featured=pinIds.length||canManagePins?pinIds:unlocked.slice().sort((a,b)=>Number(specialBadges.has(b.id))-Number(specialBadges.has(a.id))||b.tier-a.tier).slice(0,3).map(b=>b.id);
 const featuredSlots=Array.from({length:canManagePins?3:featured.length},(_,index)=>{
  const badge=BADGES.find(entry=>entry.id===featured[index]);
  return badge?{badge,progress:getProgress(badge.id)}:null;
 });
 const activePinIndex=activeBadge?pinIds.indexOf(activeBadge.id):-1;
 const remainingBadges=BADGES.flatMap(badge=>{
  const progress=getProgress(badge.id);
  return progress.tier>0&&!pinIds.includes(badge.id)?[{badge,progress}]:[];
 });
 const categories=['Tous','Kikalmo','Salons','Quiz','Mot du jour','Événements','Collection'];
 const stats=mode==='daily'?null:data[mode];
 const metrics=stats?[
  {label:'Parties terminées',value:stats.games},
  {label:'Victoires',value:stats.wins},
  {label:'Score moyen',value:points(stats.averageScore)},
  {label:'Bonnes réponses',value:stats.correct},
  {label:'Taux de réussite',value:accuracy(stats)},
  {label:'Meilleure série',value:stats.streak},
 ]:[
  {label:'Mots résolus',value:data.daily.solved},{label:'Record de jours d’affilée',value:data.daily.streak},
  {label:'Podiums',value:data.daily.podiums},{label:'Premières places',value:data.daily.wins},
 ];
 async function save(pins:BadgeSlots){
  setWorking(true);setFailure('');setNotice('');
  try {await onSave(pins);setNotice('Écussons épinglés mis à jour.');return true;}
  catch(error){setFailure(error instanceof Error?error.message:'Impossible d’enregistrer le profil.');return false;}
  finally{setWorking(false);}
 }
 async function copyProfileLink() {
  setFailure('');setNotice('');
  try {
   await navigator.clipboard.writeText(new URL('/profil?id='+data.slug,location.origin).href);
   setNotice('Lien copié.');
  } catch {
   setFailure('La copie du lien est indisponible.');
  }
 }
 function openBadge(id:BadgeId){
  setFailure('');setSelectedBadge(id);
 }
 function openPicker(index:number){
  setFailure('');setSelectedBadge(null);setPickerIndex(index);
 }
 async function chooseBadge(id:BadgeId){
  if(pickerIndex===null||working)return;
  const next=Array.from({length:Math.max(pinIds.length,pickerIndex+1)},(_,index)=>index===pickerIndex?id:pinIds[index]??null);
  if(await save(next))setPickerIndex(null);
 }
 async function removeBadge(id:BadgeId){
  if(working)return;
  if(await save(pinIds.map(value=>value===id?null:value)))setSelectedBadge(null);
 }
 const dyes={
  '--diamond-yarn':`url("#${yarnId}")`,
  ...Object.fromEntries(Object.keys(badgeDyes).map(name=>[`--dye-${name}`,`url("#${yarnId}-${name}")`])),
 } as CSSProperties;
 return <div className="showcase-content" style={dyes}>
  <svg width="0" height="0" aria-hidden="true" focusable="false" style={{position:'absolute'}}>
   <defs>
    {/* Recolor violet stitches on the existing platinum illustrations for Diamond. */}
    <filter id={yarnId} colorInterpolationFilters="sRGB">
     <feColorMatrix values={'.35 .65 0 0 0 .35 .65 0 0 0 .35 .65 0 0 0 -1 -5 6 0 0'}/>
     <feComponentTransfer>
      <feFuncR type="table" tableValues="0 .02 .07 .27 .69 1"/>
      <feFuncG type="table" tableValues=".10 .38 .66 .84 .96 1"/>
      <feFuncB type="table" tableValues=".22 .57 .82 .94 1 1"/>
     </feComponentTransfer>
     <feComposite in2="SourceGraphic" operator="atop"/>
    </filter>
    {Object.entries(badgeDyes).map(([name,palette])=><filter key={name} id={`${yarnId}-${name}`} colorInterpolationFilters="sRGB">
     <feColorMatrix values={`${yarnLuminance} ${yarnLuminance} ${yarnLuminance} 0 0 0 1 0`}/>
     <feComponentTransfer>
      <feFuncR type="table" tableValues={channelRamp(palette,0)}/>
      <feFuncG type="table" tableValues={channelRamp(palette,2)}/>
      <feFuncB type="table" tableValues={channelRamp(palette,4)}/>
     </feComponentTransfer>
    </filter>)}
   </defs>
  </svg>
  <header className="showcase-hero">
   <div className="showcase-identity">
    <div className="showcase-face"><Avatar value={data.avatar} animated={false}/></div>
    <div className="showcase-person">
     <h1>{data.name}</h1><p>{unlocked.length} écusson{unlocked.length!==1?'s':''} obtenu{unlocked.length!==1?'s':''}</p>
     {canManagePins&&data.slug&&<button type="button" className="showcase-share" onClick={copyProfileLink}><Copy size={14} aria-hidden="true"/> Copier le lien</button>}
    </div>
   </div>
   {(canManagePins||featuredSlots.some(slot=>slot&&slot.progress.tier>0))&&<div className="showcase-featured" role="group" aria-label={pinCount||canManagePins?'Écussons épinglés':'Écussons en vedette'}>
    {featuredSlots.map((slot,index)=>slot&&slot.progress.tier>0?
     <button key={index} className="showcase-featured-badge" style={{gridColumn:index+1}} type="button" aria-haspopup="dialog" aria-label={'Détails de l’écusson '+slot.badge.title} onClick={()=>openBadge(slot.badge.id)}>
      <MedalPatch badge={slot.badge} tier={slot.progress.tier} showMilestones={false}/>
      <strong>{slot.badge.title}</strong>
      {slot.badge.levels.length>1&&<small data-tier={slot.progress.tier}>{TIERS[slot.progress.tier-1]}</small>}
     </button>:canManagePins&&<button key={index} className="showcase-featured-badge showcase-featured-empty" style={{gridColumn:index+1}} type="button" aria-haspopup="dialog" aria-label={'Choisir un écusson pour l’emplacement '+(index+1)} onClick={()=>openPicker(index)}>
      <Plus size={23} aria-hidden="true"/><span>Emplacement libre</span>
     </button>)}
   </div>}
  </header>
  {pickerIndex===null&&!activeBadge&&(failure||notice)&&<p className="showcase-notice" role={failure?'alert':'status'}>{failure||notice}</p>}
  <section id={compact?undefined:'ecussons'} className="showcase-card showcase-collection" ref={collection}>
   <div className="showcase-collection-head"><h2><Medal size={22} aria-hidden="true"/> Collection d’écussons</h2>{data.own&&<span>{pinCount}/3 épinglés</span>}</div>
   <div className="showcase-collection-controls">
    <div className="showcase-filters" role="group" aria-label="Catégorie d’écussons">
     {categories.map(name=><button type="button" key={name} onClick={()=>setCategory(name)} aria-pressed={name===category}>{name}</button>)}
    </div>
    <button type="button" className="showcase-badges-toggle" aria-controls={badgeListId} aria-expanded={showAllBadges} onClick={()=>setShowAllBadges(value=>!value)}>
     {showAllBadges?'Voir les écussons obtenus':'Voir tous les écussons'}
    </button>
   </div>
   <div id={badgeListId}>
    {visibleBadges.length>0?<div className="showcase-badges">
     {visibleBadges.map(({badge,progress})=><BadgeCard key={badge.id} badge={badge} progress={progress} own={data.own&&!compact}
      pinned={pinIds.includes(badge.id)} onOpen={()=>openBadge(badge.id)}/>)}
    </div>:<p className="showcase-empty">Aucun écusson obtenu dans cette collection.</p>}
   </div>
  </section>
  <div className="showcase-sections">
   <section className="showcase-card showcase-stats">
    <h2>Statistiques</h2>
    <div className="showcase-modes" role="group" aria-label="Mode de jeu">
     {modes.map(({id,name,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={16} aria-hidden="true"/>{name}</button>)}
    </div>
    <div className="showcase-record">
     {stats?<Trophy size={25} aria-hidden="true"/>:<Timer size={25} aria-hidden="true"/>}
     <div><strong>{stats?'Meilleur score en une partie':'Meilleur chrono'}</strong>
      {stats&&<small>{stats.highScoreRoom?themeName(stats.highScoreRoom):'Aucune partie terminée'}{stats.highScoreAt!=null&&' · '+dateFormat.format(stats.highScoreAt)}</small>}
     </div>
     <b>{stats?points(stats.highScore):data.daily.bestMs===null?'—':dailyFinalDuration(data.daily.bestMs)}</b>
    </div>
    <dl>{metrics.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{typeof value==='number'?numberFormat.format(value):value}</dd></div>)}</dl>
    {stats?.bestRoom&&<p className="showcase-favorite">Le plus de bonnes réponses <strong>{themeName(stats.bestRoom)}</strong></p>}
   </section>
   <section className="showcase-card showcase-recent">
    <h2>5 dernières parties</h2>
    {data.matches.length?<ol>{data.matches.map((match,index)=><li key={match.room+'-'+match.endedAt+'-'+index}>
     <details>
      <summary><span className="showcase-match-icon">{match.room.startsWith('quiz-')?<Gamepad2 size={19}/>:<WholeWord size={19}/>}</span>
       <span className="showcase-match-name"><strong>{themeName(match.room)}</strong><small>{match.room.startsWith('quiz-')?'Quiz':'Kikalmo'} · {dateFormat.format(match.endedAt)}</small></span>
       <span className="showcase-match-score">{numberFormat.format(match.score)} pts{match.rank!==null&&<small>Place {match.rank}</small>}</span><ChevronDown size={15} aria-hidden="true"/>
      </summary>
      <p>{match.solved} bonne{match.solved!==1?'s':''} réponse{match.solved!==1?'s':''} sur {match.rounds} manche{match.rounds!==1?'s':''} jouée{match.rounds!==1?'s':''}.</p>
     </details>
    </li>)}</ol>:<p className="showcase-empty">{data.own?'Tes résultats apparaîtront ici après ta première partie terminée.':'Aucune partie récente.'}</p>}
    {data.own&&!compact&&<a href="/statistiques?vue=parties">Tout mon historique</a>}
   </section>
  </div>
  {mode==='quiz'&&<section className="showcase-card showcase-quiz-rooms">
   <div className="showcase-collection-head"><h2>Quiz par catégorie</h2>
    <button type="button" className="showcase-badges-toggle" onClick={()=>{setCategory('Quiz');setShowAllBadges(true);collection.current?.scrollIntoView({block:'start'});}}>Voir les écussons Quiz</button>
   </div>
   {data.quizRooms.length?<ul>{data.quizRooms.map(room=><li key={room.room}>
    <a href={'/quiz?room='+room.room}>
     <strong>{themeName(room.room)}</strong><b>{points(room.highScore)}</b>
     <small>{numberFormat.format(room.games)} partie{room.games!==1?'s':''}{room.rounds>0&&' · '+accuracy(room)+' de réussite'}</small>
     <small>Record</small>
    </a>
   </li>)}</ul>:<p className="showcase-empty">Aucun quiz joué pour le moment. <Link href="/quiz">Découvrir les catégories</Link></p>}
  </section>}
  {activeBadge&&<BadgeDetail badge={activeBadge} progress={getProgress(activeBadge.id)} avatar={data.avatar} own={data.own}
   dates={data.badgeDates?.[activeBadge.id]} busy={working} onClose={()=>{setFailure('');setSelectedBadge(null);}}
   actions={canManagePins&&activePinIndex>=0&&<div className="badge-detail-pin-actions">
    <button type="button" disabled={working||remainingBadges.length===0} onClick={()=>openPicker(activePinIndex)}>Remplacer</button>
    <button type="button" disabled={working} onClick={()=>void removeBadge(activeBadge.id)}>Retirer du profil</button>
    {failure&&<p className="showcase-notice" role="alert">{failure}</p>}
   </div>}
   roomsSolved={activeBadge.id==='salons'&&getProgress(activeBadge.id).tier>=4?masteredRooms:data.roomsSolved}/>}
  {pickerIndex!==null&&<BadgePicker badges={remainingBadges} working={working} failure={failure}
   onChoose={id=>void chooseBadge(id)} onClose={()=>{setFailure('');setPickerIndex(null);}}/>}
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
 async function save(pins:BadgeSlots){
  const character=localCharacter();
  const result=await fetch('/api/profil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pins,character})});
  const body=await result.json() as Pick<Showcase,'slug'|'settings'|'name'|'avatar'>&{error?:string};
  if (!result.ok) throw new Error(body.error??'Enregistrement indisponible.');
  setData(prior=>prior?{...prior,...body}:prior);
 }
 if (error) return <section className="showcase-card showcase-status"><LockKeyhole size={23} aria-hidden="true"/><p>{error}</p><button type="button" onClick={retry}>Réessayer</button>{!compact&&<Link href="/">Les salons</Link>}</section>;
 if (!data) return <p className="showcase-status" role="status">Chargement du profil…</p>;
 return <>{data.incomplete&&<p className="showcase-sync-note" role="status">Certains résultats sont momentanément indisponibles. <button type="button" onClick={retry}>Actualiser</button></p>}<ShowcaseContent compact={compact} data={data} onSave={save}/></>;
}

