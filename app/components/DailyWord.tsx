'use client';
import {dailyDuration,dailyFinalDuration,dailyRollover,dailyScore} from '../../lib/daily-ranking';
import {Check,X} from 'lucide-react';
import {CurrencyAmount} from './Currency';
import {useState,useEffect,useRef} from 'react';
import {THEMES} from '../../lib/themes';
import type {Profile,Avatar as AvatarData} from '../../lib/profile';
import Avatar from './Avatar';
import ProfilePeek from './ProfilePeek';
import useSiteKeyboard from '../hooks/useSiteKeyboard';
import MobileKeyboard,{physicalSiteKey,applyKeyboardKey} from './MobileKeyboard';
import GuessFeedback,{type Feedback} from './GuessFeedback';
import {answerFeedback} from '../../lib/answer-feedback.mjs';
type Leader={profileId?:string;rank:number;name:string;avatar:AvatarData;tries:number;solvedAt:number;elapsedMs:number;score:number};
type Daily={day:string;page:number;total:number;champion:Leader|null;podium:Leader[];theme:string;category:string;masked?:string;serverNow:number;startedAt:number|null;solvedAt:number|null;elapsedMs:number;score:number|null;attribution?:string;hints:string[];tries:number;errors:number;solved:boolean;answer?:string;source?:string;rank?:number;guesses:{text:string;result:string}[];leaders:Leader[]};
const plural=(n:number)=>`${n} essai${n>1?'s':''}`;

export function dailyShareText(data:Pick<Daily,'day'|'elapsedMs'|'rank'|'tries'>){
 const date=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'}).format(new Date(data.day+'T12:00:00Z'));
 return ['🧶 Kikalmo · Mot du jour · '+date,
  '🟧'.repeat(Math.min(8,Math.max(0,data.tries-1)))+(data.tries>9?'…':'')+'🟩',
  dailyFinalDuration(data.elapsedMs)+' · '+plural(data.tries)+(data.rank?' · N° '+data.rank+' actuellement':''),
  'Tu peux faire mieux ? https://kikalmo.fr/mot-du-jour'].join('\n');
}
function DailyShare({data}:{data:Daily}){
 const [status,setStatus]=useState(''),text=dailyShareText(data);
 async function share(){
  if(navigator.share)try{await navigator.share({text});return;}catch(e){if((e as Error).name==='AbortError')return;}
  try{await navigator.clipboard.writeText(text);setStatus('Copié !');}
  catch{setStatus('manual');}
 }
 return <div className="daily-share"><button type="button" onClick={share}>{status==='Copié !'?status:'Partager mon résultat'}</button>
 {status==='manual'&&<textarea readOnly aria-label="Résultat à copier" onFocus={e=>e.currentTarget.select()} value={text}/>}</div>;
}
const podiumPrizes = [5,3,2];

function DailyPodium({data,compact=false,inline=false}:{data:Daily|null;compact?:boolean;inline?:boolean}){
 return <aside className={inline?'daily-top-three daily-podium-inline':'daily-top-three'} aria-label="Top 3 du mot du jour" aria-busy={!data}>
  {!compact&&<h3 className="daily-top-heading"><span className="daily-cup" aria-hidden="true"/>Podium du jour</h3>}
  {!data?<p role="status">Chargement…</p>:!inline&&!data.podium?.length?<p>Le podium est encore libre.</p>:
  <ol>{podiumPrizes.map((prize,index)=>{
   const rank=index+1, leader=data.podium?.find(player=>player.rank===rank);
   return <li key={rank} data-rank={rank} data-empty={!leader || undefined}>
    <span className={'daily-podium-rank rank-'+rank} aria-label={'Place '+rank}>{rank}</span>
    {leader
     ? <Avatar value={leader.avatar} animated={false} label={leader.name}/>
     : <span className="daily-podium-placeholder" aria-hidden="true"/>}
    <span className="daily-podium-name" data-nosnippet="">
     <strong title={leader?.name}>{leader?.profileId?<ProfilePeek query={'?id='+leader.profileId} name={leader.name}>{leader.name}</ProfilePeek>:leader?.name||'Place libre'}</strong>
     {leader&&<small>{!inline&&plural(leader.tries)+' · '}{dailyFinalDuration(leader.elapsedMs)}</small>}
    </span>
    {leader&&!inline&&<CurrencyAmount currency="daily" amount={prize}/>}
   </li>;
  })}</ol>}
 </aside>;
}

export default function DailyWord({profile,onProfile}:{profile:Profile|null;onProfile:()=>void}){
 const [data,setData]=useState<Daily|null>(null),[open,setOpen]=useState(false),[answer,setAnswer]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(1);const lock=useRef(false),generation=useRef(0),pending=useRef<{text:string;id:string}|null>(null);const field=useRef<HTMLInputElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const podiumDialog=useRef<HTMLDialogElement>(null);
 const [clock,setClock]=useState(Date.now()),offset=useRef(0),loadedDay=useRef<string|null>(null);
 const retryAction=useRef<'join'|'answer'|null>(null);
 useEffect(()=>{
  const element=dialog.current;
  if(!element)return;
  if(open&&!element.open)element.showModal();
  else if(!open&&element.open)element.close();
 },[open]);
 function chooseProfile(){setOpen(false);onProfile();}
 const keyboard=useSiteKeyboard(open&&!!profile&&!!data?.startedAt&&!data?.solved);
 function receive(d:Daily){if(loadedDay.current&&loadedDay.current!==d.day){setOpen(false);setAnswer('');pending.current=null;retryAction.current=null;setVerdict(null);setPage(1);setError('');}loadedDay.current=d.day;offset.current=d.serverNow-Date.now();setClock(d.serverNow);setData(d);}
 useEffect(()=>{if(!open||!data?.startedAt||data.solved)return;const tick=()=>setClock(Date.now()+offset.current);tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer);},[open,data?.day,data?.startedAt,data?.solved]);const [verdict,setVerdict]=useState<Feedback|null>(null);
 async function load(selected=page){const g=++generation.current;try{const r=await fetch('/api/daily?page='+selected);const d:any=await r.json();if(!r.ok)throw Error(d.error);if(g===generation.current){receive(d);setError('');}}catch(e:any){if(g===generation.current){retryAction.current=null;setError(e.message||'Le défi est indisponible.');}}}
 useEffect(()=>{void load(page);const refresh=()=>{if(!document.hidden&&!lock.current)void load(page);};const timer=setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);return()=>{generation.current++;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}},[page]);
 useEffect(()=>{if(!data)return;const delay=Math.max(100,dailyRollover(Date.now()+offset.current)-(Date.now()+offset.current)+100);const timer=setTimeout(()=>{void load(1);},delay);return()=>clearTimeout(timer);},[data?.day]);
 async function post(action:'join'|'answer',text=answer.trim()){if(!profile||!data||lock.current)return;if(action==='answer'&&!text)return;lock.current=true;setBusy(true);retryAction.current=null;const request=++generation.current;setError('');if(action==='answer')setVerdict(answerFeedback('sending'));if(action==='answer'&&pending.current?.text!==text)pending.current={text,id:crypto.randomUUID()};try{const r=await fetch('/api/daily',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),body:JSON.stringify({action,day:data.day,name:profile.name,avatar:profile.avatar,answer:text,requestId:pending.current?.id})});const d:any=await r.json();if(request!==generation.current)return;if(!r.ok){if(r.status===409){void load();return;}throw Error(d.error);}receive(d);setPage(1);if(action==='answer'){const result=d.guesses?.at(-1)?.result||'wait';setVerdict(answerFeedback(result,{answer:text,daily:true}));if(result==='incorrect'||result==='close'){if(!field.current||field.current.value.trim()===text){setAnswer(text);requestAnimationFrame(()=>field.current?.select());}}else if(!field.current||field.current.value.trim()===text)setAnswer('');pending.current=null;if(d.solved)requestAnimationFrame(()=>document.querySelector('.daily-success')?.scrollIntoView({block:'center'}));}}catch(e:any){if(request!==generation.current)return;retryAction.current=action;setError(e.message||'Envoi impossible. Réessaie sans perdre d’essai.');if(action==='answer')setVerdict({kind:'error',title:'Non envoyé',text:e.message||'Tu peux réessayer sans pénalité.'});}finally{lock.current=false;setBusy(false);}}
 useEffect(()=>{setVerdict(null)},[data?.day]);
 useEffect(()=>{if(open&&profile&&data?.startedAt&&!data.solved)field.current?.focus({preventScroll:true});},[open,!!profile,data?.startedAt]);
 useEffect(()=>{if(open&&profile&&data)void post('join')},[open,profile?.name,JSON.stringify(profile?.avatar),data?.day]);
 const elapsed=data?.startedAt?Math.max(0,(data.solvedAt??clock)-data.startedAt):0;
 const theme=THEMES.find(t=>t.id===data?.theme);const pages=Math.max(1,Math.ceil((data?.total||0)/10));
 const category=data?.theme==='daily'?data?.category:theme?.label;
 const retry=error&&<div className="notice error" role="alert">{error} <button type="button" className="text-button" disabled={busy} onClick={()=>retryAction.current?void post(retryAction.current,pending.current?.text):void load()}>Réessayer</button></div>;
 const chooseName=<button type="button" className="primary" onClick={chooseProfile}>Créer mon profil</button>;
 return <div id="mot-du-jour" className={'daily-section daily-shortcut'+(keyboard.custom?' daily-custom':'')}>
  <a href="/mot-du-jour" className="lobby-shortcut daily-launch" onClick={event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
   event.preventDefault();setOpen(true);
  }} aria-haspopup="dialog"
   aria-label={data?.solved?'Mot du jour · voir mon résultat':data?.startedAt?'Mot du jour · reprendre le défi':'Mot du jour · démarrer le chrono'}>
   <span className="daily-launch-title"><span className="daily-book" aria-hidden="true"/>Mot du jour</span>
   {data?.solved&&<Check className="daily-shortcut-check" size={16} aria-hidden="true"/>}
   <span className="daily-launch-action" aria-hidden="true">{data?.solved?'Mon résultat':data?.startedAt?'Reprendre':'Jouer'}</span>
  </a>
  {keyboard.mobile?<button type="button" className="lobby-shortcut daily-podium-button" onClick={()=>podiumDialog.current?.showModal()}
   aria-haspopup="dialog" aria-label="Podium du Mot du jour" title="Podium du Mot du jour">
   <span className="daily-cup" aria-hidden="true"/>
  </button>:error&&!data?<div className="daily-podium-unavailable" role="status">Podium indisponible
   <button type="button" className="text-button" onClick={()=>void load()}>Réessayer</button>
  </div>:<DailyPodium data={data} compact inline/>}
  <dialog ref={dialog} className="daily-dialog" aria-labelledby="daily-dialog-title"
   onCancel={()=>setOpen(false)} onClose={e=>{if(!e.currentTarget.open)setOpen(false);}}
   onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
   {open&&<div className="daily-dialog-panel" data-nosnippet="">
    <header className="daily-dialog-heading">
     <span className="daily-book" aria-hidden="true"/><div><h2 id="daily-dialog-title">Mot du jour</h2>
      {category&&<p className="daily-dialog-category">{category}</p>}</div>
     <button type="button" className="daily-dialog-close" aria-label="Fermer le défi" onClick={()=>setOpen(false)}><X size={22} aria-hidden="true"/></button>
    </header>
    {!data?(retry||<p className="daily-dialog-loading" role="status">Chargement…</p>):<div className="daily-layout">
     <section className="daily-puzzle" aria-label="Défi du jour">
      {retry}
      {data.startedAt&&<div className={'daily-stopwatch'+(data.solved?' stopped':'')} role="timer" aria-label={data.solved?'Temps final':'Temps écoulé'} aria-live="off">
       <span><span className="daily-hourglass" aria-hidden="true"/>{data.solved?'Temps final':'Chrono en cours'}</span>
       <strong>{data.solved?dailyFinalDuration(elapsed):dailyDuration(elapsed)}</strong>
       <button className="daily-mobile-close" type="button" aria-label="Fermer le Mot du jour" onClick={()=>setOpen(false)}><X size={20} aria-hidden="true"/></button>
      </div>}
      {!data.startedAt?<div className="daily-start">
       {!profile?<><p>Choisis ton pseudo pour jouer.</p>{chooseName}</>:busy?<p role="status">Démarrage…</p>:!error&&<button type="button" className="primary" onClick={()=>void post('join')}>Démarrer le défi</button>}
      </div>:<>
       {data.solved?<div className="daily-success" role="status">
        <strong>Bien joué, {profile?.name} !</strong>
        <p>{data.answer}</p>
        {data.attribution&&<p className="daily-attribution">{data.attribution}</p>}
        {data.source&&<a href={data.source} target="_blank" rel="noreferrer" className="image-credit">Source</a>}
        <span>{data.rank&&<>N° {data.rank} · </>}{plural(data.tries)} · score {data.score}</span>
        <DailyShare key={data.day} data={data}/>
       </div>:<>
        <div className="daily-masked" aria-label="Phrase à trouver" onPointerDown={()=>field.current?.focus({preventScroll:true})}>{data.masked}</div>
        {!profile?chooseName:<form onSubmit={e=>{e.preventDefault();void post('answer')}} className="daily-form">
         <div>
          <input ref={field} id="daily-answer" aria-label="Ta réponse avec les voyelles" onPaste={e=>{if(keyboard.custom){e.preventDefault();applyKeyboardKey(e.clipboardData.getData('text'),answer,setAnswer,field)}}}
           autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" maxLength={500}
           value={answer} onChange={e=>setAnswer(e.target.value)} readOnly={keyboard.custom} inputMode={keyboard.custom?'none':'text'}
           onKeyDown={e=>{if(keyboard.custom)physicalSiteKey(e,answer,setAnswer,field)}} placeholder="Avec les voyelles…"/>
          <button className="primary" onPointerDown={e=>{e.preventDefault();field.current?.focus({preventScroll:true});}} onMouseDown={e=>e.preventDefault()} disabled={busy||!answer.trim()||answer.length>500}>{busy?'Envoi…':'Valider'}</button>
         </div>
        </form>}
        {!error&&(verdict||data.guesses.length>0)&&<GuessFeedback feedback={verdict||answerFeedback(data.guesses.at(-1)!.result,{answer:data.guesses.at(-1)!.text,daily:true})}/>}
        <div className="daily-hints" aria-live="polite">
         {data.hints.map((h,i)=><p key={i}><strong>Indice {i+1}</strong> {h}</p>)}
         {data.errors>=9&&<p><strong>Indice 3</strong> Une voyelle est révélée.</p>}
        </div>
       </>}
       {data.guesses.length>0&&<details className="daily-history">
        <summary>{plural(data.tries)}</summary>
        <ol>{data.guesses.map((g,i)=><li key={i}><span>{i+1}. {g.text}</span><strong>{g.result==='correct'?'Trouvé':g.result==='close'?'Proche':'À réessayer'}</strong></li>)}</ol>
       </details>}
       {!data.solved&&profile&&<MobileKeyboard mobile={keyboard.mobile} custom={keyboard.custom} value={answer} onChange={setAnswer} onSubmit={()=>void post('answer')} onNative={keyboard.setNative} input={field} disabled={busy} onLast={()=>{setAnswer(data.guesses.at(-1)?.text||'');requestAnimationFrame(()=>{field.current?.focus({preventScroll:true});field.current?.select();})}}/>}
      </>}
      <details className="daily-help">
       <summary>Règles et score</summary>
       <p>Retrouve la phrase avec ses voyelles. Un indice apparaît après 3 puis 6 erreurs, une voyelle après 9.</p>
       <p>Le chrono continue si tu fermes le défi. Nouvelle phrase à minuit, heure de Paris.</p>
       <p>Le plus petit score gagne. Chaque seconde entamée vaut 1 point, chaque erreur en ajoute 60. En cas d’égalité, le moins d’essais l’emporte, puis la première bonne réponse.</p>
       {data.startedAt&&!data.solved&&<p>Score actuel · <strong>{dailyScore(elapsed,data.tries+1)}</strong></p>}
       <p>Le podium rapporte 5, 3 et 2 étoiles. Une tentative suffit pour gagner 1 étoile hors podium. Les étoiles sont versées après minuit.</p>
      </details>
     </section>
     <div className="daily-standings">
      <DailyPodium data={data}/>
      {data.total>0&&<details className="daily-ranking">
       <summary>Classement complet</summary>
       <ol start={(data.page-1)*10+1}>{data.leaders.map(p=><li key={p.rank} className={p.rank===1?'daily-first':''}>
        <span>{p.rank}</span><Avatar value={p.avatar} label={'Avatar de '+p.name}/>
        <div><strong>{p.profileId?<ProfilePeek query={'?id='+p.profileId} name={p.name}>{p.name}</ProfilePeek>:p.name}</strong>
         <small>{plural(p.tries)} · {dailyFinalDuration(p.elapsedMs)} · score {p.score}</small>
        </div>
        <CurrencyAmount currency="daily" amount={podiumPrizes[p.rank-1]??1}/>
       </li>)}</ol>
       {pages>1&&<nav className="daily-pages" aria-label="Pages du classement">
        <button disabled={busy||page<=1} onClick={()=>setPage(p=>p-1)}>Précédent</button><span>{data.page} / {pages}</span>
        <button disabled={busy||page>=pages} onClick={()=>setPage(p=>p+1)}>Suivant</button>
       </nav>}
      </details>}
     </div>
    </div>}
   </div>}
  </dialog>
  {keyboard.mobile&&<dialog ref={podiumDialog} className="daily-dialog daily-podium-dialog" aria-labelledby="daily-podium-title"
   onClick={e=>{if(e.target===e.currentTarget)podiumDialog.current?.close();}}>
   <header className="daily-dialog-heading">
    <span className="daily-cup" aria-hidden="true"/><h2 id="daily-podium-title">Podium du Mot du jour</h2>
    <button type="button" className="daily-dialog-close" aria-label="Fermer le podium" onClick={()=>podiumDialog.current?.close()}><X size={22} aria-hidden="true"/></button>
   </header>
   {error&&!data?retry:<DailyPodium data={data} compact/>}
  </dialog>}
 </div>;
}
