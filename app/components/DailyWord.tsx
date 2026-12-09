'use client';
import {dailyDuration,dailyFinalDuration,dailyRollover,dailyScore} from '../../lib/daily-ranking';
import {Check,X} from 'lucide-react';
import {CurrencyAmount,CurrencyIcon} from './Currency';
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

const podiumPrizes = [5,3,2];

function DailyPodium({data,compact=false}:{data:Daily|null;compact?:boolean}){
 if(compact&&!data?.podium?.length)return null;
 return <aside className={'daily-top-three'+(compact?' daily-podium-compact':'')} aria-label="Top 3 du mot du jour" aria-busy={!data}>
  <div className="daily-top-heading">
   <strong>Podium du jour</strong>
   {data&&<small className={compact?'desktop-podium-detail':undefined}>{data.total} {data.total===1?'personne a trouvé':'personnes ont trouvé'}</small>}
  </div>
  <ol>{podiumPrizes.map((prize,index)=>{
   const rank=index+1, leader=data?.podium?.find(player=>player.rank===rank);
   return <li key={rank} data-rank={rank} data-empty={!leader || undefined}>
    <span className={'daily-podium-rank rank-'+rank} aria-label={'Place '+rank}>{rank}</span>
    {leader
     ? <Avatar value={leader.avatar} animated={false} label={compact?undefined:leader.name}/>
     : <span className="daily-podium-placeholder" aria-hidden="true"/>}
    <span className="daily-podium-name">
     <strong title={compact?leader?.name:undefined}>{leader?.profileId?<ProfilePeek query={'?id='+leader.profileId} name={leader.name}>{leader.name}</ProfilePeek>:leader?.name||(data?'Place libre':'—')}</strong>
     {leader&&<small className={compact?'desktop-podium-detail':undefined}>{plural(leader.tries)} · {dailyFinalDuration(leader.elapsedMs)}</small>}
    </span>
    {leader&&(compact
     ? <span className="desktop-podium-detail podium-star-prize"><CurrencyAmount currency="daily" amount={prize}/></span>
     : <CurrencyAmount currency="daily" amount={prize}/>)}
   </li>;
  })}</ol>
  {!compact&&<p>Étoiles créditées après minuit, heure de Paris.</p>}
 </aside>;
}

export default function DailyWord({profile,onProfile}:{profile:Profile|null;onProfile:()=>void}){
 const [data,setData]=useState<Daily|null>(null),[open,setOpen]=useState(false),[answer,setAnswer]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[page,setPage]=useState(1);const lock=useRef(false),generation=useRef(0),pending=useRef<{text:string;id:string}|null>(null);const field=useRef<HTMLInputElement>(null);
 const dialog=useRef<HTMLDialogElement>(null);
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
 async function post(action:'join'|'answer',text=answer.trim()){if(!profile||!data||lock.current)return;if(action==='answer'&&!text)return;lock.current=true;setBusy(true);retryAction.current=null;const request=++generation.current;setError('');if(action==='answer')setVerdict(answerFeedback('sending'));if(action==='answer'&&pending.current?.text!==text)pending.current={text,id:crypto.randomUUID()};try{const r=await fetch('/api/daily',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),body:JSON.stringify({action,day:data.day,name:profile.name,avatar:profile.avatar,answer:text,requestId:pending.current?.id})});const d:any=await r.json();if(request!==generation.current)return;if(!r.ok){if(r.status===409){void load();return;}throw Error(d.error);}receive(d);setPage(1);if(action==='answer'){const result=d.guesses?.at(-1)?.result||'wait';setVerdict(answerFeedback(result,{answer:text,daily:true}));if(result==='incorrect'||result==='close'){if(!field.current||field.current.value.trim()===text){setAnswer(text);requestAnimationFrame(()=>field.current?.select());}}else if(!field.current||field.current.value.trim()===text)setAnswer('');pending.current=null;if(d.solved)requestAnimationFrame(()=>document.querySelector('.daily-success')?.scrollIntoView({block:'center'}));}}catch(e:any){if(request!==generation.current)return;retryAction.current=action;setError(e.message||'Envoi impossible. Réessaie : un même envoi ne compte qu’une fois.');if(action==='answer')setVerdict({kind:'error',title:'Non envoyé',text:e.message||'Réessaie : ton essai ne sera pas compté deux fois.'});}finally{lock.current=false;setBusy(false);}}
 useEffect(()=>{setVerdict(null)},[data?.day]);
 useEffect(()=>{if(open&&profile&&data?.startedAt&&!data.solved)field.current?.focus({preventScroll:true});},[open,!!profile,data?.startedAt]);
 useEffect(()=>{if(open&&profile&&data)void post('join')},[open,profile?.name,JSON.stringify(profile?.avatar),data?.day]);
 const elapsed=data?.startedAt?Math.max(0,(data.solvedAt??clock)-data.startedAt):0;
 const theme=THEMES.find(t=>t.id===data?.theme);const pages=Math.max(1,Math.ceil((data?.total||0)/10));
 const category=data?.theme==='daily'?data?.category:theme?.label;
 return <div className="lobby-daily-feature"><div id="mot-du-jour" className={'daily-section daily-shortcut'+(keyboard.custom?' daily-custom':'')}>
  <button type="button" className="lobby-shortcut daily-launch" onClick={()=>setOpen(true)} aria-haspopup="dialog"
   aria-label={data?.solved?'Mot du jour · voir mon résultat':data?.startedAt?'Mot du jour · reprendre le défi':'Mot du jour'}>
   <CurrencyIcon currency="daily"/>
   <span className="shortcut-kicker" aria-hidden="true">{data?.solved?'Défi réussi':data?.startedAt?'Défi en cours':'Défi quotidien'}</span>
   <span className="shortcut-title">Mot du jour</span>
   <span className="shortcut-action" aria-hidden="true">{data?.solved?'Mon résultat':data?.startedAt?'Reprendre':'Jouer'}</span>
   {data?.solved&&<Check className="daily-shortcut-check" size={15} aria-hidden="true"/>}
  </button>
 <dialog ref={dialog} className="daily-dialog" aria-labelledby="daily-dialog-title"
  onCancel={()=>setOpen(false)} onClose={e=>{if(!e.currentTarget.open)setOpen(false);}}
  onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
  {open&&<div className="daily-dialog-panel">
   <header className="daily-dialog-heading">
    <div><h2 id="daily-dialog-title">Le mot du jour</h2>
     {category&&<p className="daily-dialog-category">{category}</p>}</div>
    <button type="button" className="daily-dialog-close" aria-label="Fermer le défi" onClick={()=>setOpen(false)}><X size={22} aria-hidden="true"/></button>
   </header>
 {error&&<div className="notice error" role="alert">{error} <button className="text-button" disabled={busy} onClick={()=>retryAction.current?void post(retryAction.current,pending.current?.text):void load()}>Réessayer</button></div>}
 {!data?<p className="daily-dialog-loading" role="status">Chargement du mot du jour…</p>:<div className="daily-layout"><section className="daily-puzzle"><div className="daily-meta"><span>{data.theme==='daily'?'✦ '+data.category:<>{theme?.icon} {theme?.label}</>}</span><span>{data.day.split('-').reverse().join('/')} · heure de Paris</span></div><h3>Retrouvez les voyelles.</h3>{data.startedAt&&<div className={'daily-stopwatch'+(data.solved?' stopped':'')} role="timer" aria-label={data.solved?'Temps final':'Temps écoulé'} aria-live="off"><span>{data.solved?'Temps final':'Chrono en cours'}</span><strong>{data.solved?dailyFinalDuration(elapsed):dailyDuration(elapsed)}</strong><small>{data.solved?'Chrono arrêté à la bonne réponse':'Continue après fermeture et actualisation'}</small></div>}{!data.startedAt?<div className="daily-start"><p>Le chrono démarre à la première ouverture avec votre personnage. La phrase apparaît dès que le départ est enregistré.</p>{!profile?<button className="primary" onClick={chooseProfile}>Choisir mon pseudo et mon Muppet</button>:busy?<p role="status">Démarrage du chrono…</p>:<button className="primary" onClick={()=>void post('join')}>Démarrer le défi</button>}</div>:<><div className="daily-masked" aria-label="Phrase à trouver" onPointerDown={()=>field.current?.focus({preventScroll:true})}>{data.masked}</div><p className="daily-count" aria-live="polite">{plural(data.tries)} · {data.errors} erreur{data.errors>1?'s':''}</p>{data.solved?<div className="daily-success" role="status"><strong>Bien joué, {profile?.name} !</strong><p>{data.answer}</p>{data.source&&<a href={data.source} target="_blank" rel="noreferrer" className="image-credit">Source de la phrase ↗</a>}<p className="daily-attribution">{data.attribution}</p><span>{plural(data.tries)} · {data.solved?dailyFinalDuration(elapsed):dailyDuration(elapsed)} · score {data.score} · position n° {data.rank}. Revenez demain pour un nouveau mot.</span></div>:!profile?<button className="primary" onClick={chooseProfile}>Choisir mon pseudo et mon Muppet</button>:<form onSubmit={e=>{e.preventDefault();void post('answer')}} className="daily-form"><label htmlFor="daily-answer">Votre proposition</label><div><input ref={field} id="daily-answer" onPaste={e=>{if(keyboard.custom){e.preventDefault();applyKeyboardKey(e.clipboardData.getData('text'),answer,setAnswer,field)}}} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send" maxLength={500} value={answer} onChange={e=>setAnswer(e.target.value)} readOnly={keyboard.custom} inputMode={keyboard.custom?'none':'text'} onKeyDown={e=>{if(keyboard.custom)physicalSiteKey(e,answer,setAnswer,field)}} placeholder="Votre réponse complète, avec les voyelles…"/><button className="primary" onPointerDown={e=>{e.preventDefault();field.current?.focus({preventScroll:true});}} onMouseDown={e=>e.preventDefault()} disabled={busy||!answer.trim()||answer.length>500}>{busy?'Envoi…':'Proposer'}</button></div></form>}
 <p className="daily-score-note">{data.solved?'Score final':'Score actuel'} : <strong>{data.solved?data.score:dailyScore(elapsed,data.tries+1)}</strong><span> · temps en secondes (arrondi au supérieur) + 60 par essai raté. Le plus petit score gagne.</span></p><GuessFeedback feedback={verdict||(error?{kind:'error',title:'Connexion',text:error}:data.guesses.length?answerFeedback(data.guesses.at(-1)!.result,{answer:data.guesses.at(-1)!.text,daily:true}):null)}/><div className="daily-hints" aria-live="polite">{data.hints.map((h,i)=><p key={i}><strong>Indice {i+1}</strong> {h}</p>)}{data.errors>=9&&<p><strong>Indice 3</strong> Une voyelle est maintenant révélée.</p>}</div><p className="daily-help">Indices après 3 et 6 erreurs, puis une voyelle après 9. Le chrono ne se met jamais en pause ; aucun délai ne vous élimine. Nouvelle phrase à minuit à Paris. Progression conservée pour votre personnage.</p>{data.guesses.length>0&&<details className="daily-history"><summary>Mes {plural(data.tries)}</summary><ol>{data.guesses.map((g,i)=><li key={i}><span>{i+1}. {g.text}</span><strong>{g.result==='correct'?'✓ Trouvé':g.result==='close'?'Proche':'À réessayer'}</strong></li>)}</ol></details>}{!data.solved&&profile&&<MobileKeyboard mobile={keyboard.mobile} custom={keyboard.custom} value={answer} onChange={setAnswer} onSubmit={()=>void post('answer')} onNative={keyboard.setNative} input={field} disabled={busy} onLast={()=>{setAnswer(data.guesses.at(-1)?.text||'');requestAnimationFrame(()=>{field.current?.focus({preventScroll:true});field.current?.select();})}}/>}</>}</section>
 <div className="daily-standings"><DailyPodium data={data}/><aside className="daily-ranking"><h3>Classement du jour</h3><p>Score = temps en secondes (arrondi au supérieur) + 60 par essai raté. Le plus petit score gagne. À égalité : moins d’essais, puis première bonne réponse. Exemple : 2 min et 2 essais donnent 180, comme 3 min en 1 essai ; le joueur en 1 essai passe devant.</p><p className="daily-prizes"><CurrencyIcon currency="daily"/> Étoiles de laine · 1er : 5 · 2e : 3 · 3e : 2 · autres participants : 1. Une proposition suffit pour participer.</p>{data.rank&&<div className="daily-my-rank" role="status">Votre position : <strong>n° {data.rank}</strong> · {plural(data.tries)} · {data.solved?dailyFinalDuration(elapsed):dailyDuration(elapsed)} · score {data.score}</div>}{!data.total?<p className="daily-empty">Personne n’a encore trouvé. À vous d’ouvrir le bal !</p>:<><ol start={(data.page-1)*10+1}>{data.leaders.map(p=><li key={p.rank} className={p.rank===1?'daily-first':''}><span>{p.rank}</span><Avatar value={p.avatar} label={'Muppet de '+p.name}/><div><strong>{p.profileId?<ProfilePeek query={'?id='+p.profileId} name={p.name}>{p.name}</ProfilePeek>:p.name}</strong><small>{plural(p.tries)} · {dailyFinalDuration(p.elapsedMs)}<br/>Score : {p.score}</small></div><CurrencyAmount currency="daily" amount={p.rank===1?5:p.rank===2?3:p.rank===3?2:1}/></li>)}</ol><nav className="daily-pages" aria-label="Pages du classement"><button disabled={busy||page<=1} onClick={()=>setPage(p=>p-1)}>← Précédent</button><span>{data.page} / {pages}</span><button disabled={busy||page>=pages} onClick={()=>setPage(p=>p+1)}>Suivant →</button></nav><small>{data.total} joueur{data.total>1?'s':''} ayant trouvé</small></>}</aside></div></div>}
  </div>}
 </dialog>
 </div>
 <DailyPodium data={data} compact/>
 </div>;
}
