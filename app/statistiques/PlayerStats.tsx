'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {usePrivacySettings} from '../components/PrivacyControls';
import {QUIZ_THEMES,THEMES} from '../../lib/themes';
import type {StatsMode} from '../../lib/stats';
import type {PersonalArchive,summarize} from '../../lib/player-stats';
type Data=ReturnType<typeof summarize>&{allowed:boolean;hasKey:boolean;linked:boolean;linkedElsewhere:boolean;devices:number};
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
const before=(days:number)=>{const d=new Date(today()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-days);return d.toISOString().slice(0,10);};
const n=(v:number)=>new Intl.NumberFormat('fr-FR').format(v||0);
const time=(ms:number)=>ms>=3600000?(ms/3600000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' h':ms>=60000?Math.round(ms/60000)+' min':Math.round(ms/1000)+' s';
const themeLabel=(room:string)=>THEMES.find(t=>t.id===room)?.label||room;
const score=(value:number|null)=>value===null?'—':n(value);
function CategoryStats({themes,quiz}:{themes:Data['themes'];quiz:boolean}){
 const rows=themes.filter(t=>t.room.startsWith('quiz-')===quiz)
  .sort((a,b)=>(b.highScore??-1)-(a.highScore??-1)||themeLabel(a.room).localeCompare(themeLabel(b.room),'fr'));
 const remaining=quiz?QUIZ_THEMES.filter(t=>!rows.some(r=>r.room===t.id)):[];
 const title=quiz?'Catégories de QUIZKALMO':'Thèmes des mots';
 return <section className="ps-panel ps-categories">
  <h2>{title}</h2>
  {rows.length?<div className="ps-scroll"><table aria-label={title}>
   <thead><tr><th>Thème</th><th>Record</th><th>Parties rejointes</th><th>Victoires</th><th>Bonnes réponses</th><th>Points cumulés</th></tr></thead>
   <tbody>{rows.map(t=><tr key={t.room}><th scope="row">{themeLabel(t.room)}</th>
    <td><strong>{score(t.highScore)}</strong></td><td>{n(t.games)}</td><td>{n(t.wins)}</td><td>{n(t.correct)}</td><td>{n(t.points)}</td>
   </tr>)}</tbody>
  </table></div>:<p>Aucune activité {quiz?'en mode QUIZKALMO':'en mode Mots'} sur cette période.</p>}
  {remaining.length>0&&<details><summary>Catégories sans activité sur cette période ({remaining.length})</summary>
   <ul>{remaining.map(t=><li key={t.id}>{t.label}</li>)}</ul>
  </details>}
 </section>;
}
export default function PlayerStats({initialMode}:{initialMode:StatsMode}){
 const privacy=usePrivacySettings(),[mode,setMode]=useState<StatsMode>(initialMode),[data,setData]=useState<Data|null>(null),[from,setFrom]=useState(before(29)),[to,setTo]=useState(today()),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState<PersonalArchive|null>(null),[confirmDelete,setConfirmDelete]=useState(false);const input=useRef<HTMLInputElement>(null),serial=useRef(0);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const request=++serial.current;
  const current=()=>!signal?.aborted&&request===serial.current;
  setLoading(true);setError('');
  try{
   const response=await fetch(`/api/player-stats?from=${from}&to=${to}&mode=${mode}`,{cache:'no-store',signal});
   const result=await response.json() as Data&{error?:string};
   if(!response.ok)throw Error(result.error||'Chargement impossible.');
   if(current())setData(result);
  }catch(e){if(current())setError((e as Error).message);}
  finally{if(current())setLoading(false);}
 },[from,to,mode]);
 useEffect(()=>{
  // Group rapid date changes and cancel the previous period before showing its records.
  const controller=new AbortController();
  const timer=window.setTimeout(()=>void load(controller.signal),100);
  return()=>{window.clearTimeout(timer);controller.abort();};
 },[load,privacy?.choice]);
 async function act(action:string,extra:Record<string,unknown>={}){setBusy(true);setError('');setNotice('');try{const r=await fetch('/api/player-stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra})});const d=await r.json() as {error?:string;key?:string};if(!r.ok)throw Error(d.error||'Opération impossible.');setPending(null);setNotice(action==='create-key'?'Clé créée. Garde-la pour retrouver cet historique sur un autre appareil.':action==='export-key'?'Clé prête à copier ou à télécharger.':action==='import-key'?'Clé importée. Les statistiques des appareils associés sont regroupées ici.':action==='unlink-key'?'Navigateur dissocié. Son historique reste accessible depuis ce navigateur.':'Import terminé. Les entrées déjà présentes ne sont pas comptées deux fois.');await load();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function download(){setBusy(true);setError('');try{const r=await fetch('/api/player-stats?export=1',{cache:'no-store'});if(!r.ok){const d=await r.json() as {error?:string};throw Error(d.error||'Export impossible.');}const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Kikalmo_mes_statistiques.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function preview(file?:File){setError('');setPending(null);if(!file)return;try{if(file.size>3000000)throw Error('La sauvegarde ne doit pas dépasser 3 Mo.');const archive=JSON.parse(await file.text());if(archive.format!=='kikalmo-personal-stats'||archive.version!==1||![archive.events,archive.sessions,archive.daily].every(Array.isArray))throw Error('Sélectionne un export de statistiques Kikalmo.');setPending(archive);}catch(e){setError((e as Error).message);}finally{if(input.current)input.current.value='';}}
 async function erase(){setBusy(true);setError('');try{const r=await fetch('/api/player-stats',{method:'DELETE'});if(!r.ok)throw Error('L’effacement n’a pas pu être terminé. Réessaie.');setConfirmDelete(false);setNotice('Historique statistique effacé. Les prochaines parties pourront créer de nouvelles statistiques tant que leur collecte reste acceptée sur les appareils concernés.');await load();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const lobby=mode==='quiz'?'/quiz':'/';
 const total=data?.allowed?data.totals:null,guesses=total?total.correct+total.incorrect+total.close:0;
 const rows=data?.days||[],step=Math.max(1,Math.ceil(rows.length/30)),chart=Array.from({length:Math.ceil(rows.length/step)},(_,i)=>{const chunk=rows.slice(i*step,(i+1)*step);return {label:chunk[0].day,games:chunk.reduce((a,d)=>a+d.games,0),correct:chunk.reduce((a,d)=>a+d.correct,0)};}),max=Math.max(1,...chart.map(r=>r.correct));
 return <><p className="ps-intro">Suivez votre progression, vos thèmes et vos bonnes réponses.</p>{loading&&<p role="status">Actualisation de vos statistiques…</p>}{error&&<p className="ps-error" role="alert">{error} <button onClick={()=>void load()}>Réessayer</button></p>}{notice&&<p className="ps-notice" role="status">{notice}</p>}
 {data&&!data.allowed?<section className="ps-panel"><h2>Un historique seulement avec votre accord.</h2><p>Acceptez les statistiques pour enregistrer votre progression. Le jeu reste accessible sans cet accord. Les anciennes parties sans collecte ne peuvent pas être reconstituées.</p><p>La récupération de données déjà enregistrées ne nécessite pas un nouvel accord.</p><div className="ps-actions"><button className="ps-button" disabled={busy} onClick={download}>Exporter les statistiques déjà enregistrées</button></div><div className="ps-actions"><button className="ps-button" disabled={privacy?.busy} onClick={()=>void privacy?.choose(true)}>Accepter les statistiques</button><a className="ps-button" href={lobby}>Continuer à jouer sans statistiques</a><button className="ps-button" onClick={privacy?.showSettings}>Mes préférences</button></div></section>:total&&data?<>
 <section className="ps-panel ps-key"><div><h2>Une clé pour votre compte</h2><p>La clé se gère désormais dans Mon compte. Elle retrouve le personnage, les achats, les monnaies, les amis et la progression. Une ancienne clé de statistiques doit être liée depuis votre appareil d’origine.</p><a className="ps-button" href="/compte">Ouvrir Mon compte</a></div></section>
 <section className="ps-panel ps-tools"><div className="stats-mode-switch" role="group" aria-label="Mode de jeu des statistiques">{([['all','Tous les modes'],['words','Mots'],['quiz','QUIZKALMO']] as const).map(([value,label])=><button className="ps-button" type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{label}</button>)}</div><div className="ps-period">{[7,30,90,395].map(days=><button className="ps-button" key={days} onClick={()=>{setFrom(before(days-1));setTo(today());}}>{days===395?'Tout l’historique':days+' jours'}</button>)}<label>Du <input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label><label>Au <input type="date" value={to} min={from} max={today()} onChange={e=>setTo(e.target.value)}/></label></div><div className="ps-actions"><button className="ps-button" onClick={download} disabled={busy}>Exporter tout (JSON)</button><button className="ps-button" onClick={()=>input.current?.click()} disabled={busy}>Importer une sauvegarde</button><input ref={input} type="file" hidden accept="application/json,.json" onChange={e=>void preview(e.target.files?.[0])}/><button className="ps-button" onClick={()=>window.print()}>Imprimer / PDF de la période</button></div><small>Historique conservé 395 jours maximum. Export/import : 3 Mo et 20 000 entrées maximum. Les détails importés sont personnels et ne changent aucun classement.</small></section>
 {pending&&<section className="ps-panel"><h2>Importer cet historique ?</h2><p>{n(pending.events.length)} événements, {n(pending.sessions.length)} sessions et {n(pending.daily.length)} participations au défi du jour. Les entrées de plus de 395 jours seront ignorées. Aucun compte ni cookie n’est restauré depuis ce fichier.</p><div className="ps-actions"><button className="ps-button" disabled={busy} onClick={()=>void act('import',{archive:pending})}>Confirmer l’import</button><button className="ps-button" onClick={()=>setPending(null)}>Annuler</button></div></section>}
 <p className="ps-range">{data.mode==='quiz'?'QUIZKALMO':data.mode==='words'?'Mots':'Tous les modes'} · Période du {data.from} au {data.to} · {data.imported?n(data.imported)+' événements importés dans cette période':'Données enregistrées, y compris avant l’ajout du filtre'}</p>
 <section className="ps-record" aria-label="Scores des parties terminées">
  <div><h2>Meilleur score en une partie</h2>
   <strong>{score(total.highScore)}{total.highScore!==null&&' pts'}</strong>
   <span>{total.highScoreRoom&&total.highScoreDay?
    <>{total.highScoreRoom.startsWith('quiz-')?'QUIZKALMO':'Mots'} · {themeLabel(total.highScoreRoom)} · <time dateTime={total.highScoreDay}>{total.highScoreDay.split('-').reverse().join('/')}</time></>
    :'Aucune partie terminée sur cette période.'}</span>
  </div>
  <div><span>Score moyen</span><strong>{score(total.averageScore)}{total.averageScore!==null&&' pts'}</strong></div>
  <div><span>Parties terminées</span><strong>{n(total.completed)}</strong></div>
 </section>
 <div className="ps-kpis">{[[n(total.games),'Parties rejointes'],[n(total.wins),'Victoires'],[n(total.correct),'Bonnes réponses'],[n(total.points),'Points marqués'],[guesses?Math.round(100*total.correct/guesses)+' %':'—','Réussite des propositions'],[total.solves?(total.solveMs/total.solves/1000).toFixed(1)+' s':'—','Temps moyen pour trouver'],[time(total.activeMs),'Temps actif'],[n(total.bestStreak),'Meilleure série'],[n(total.sessions),'Sessions'],[n(total.dailySolved)+' / '+n(total.dailyPlayed),'Défis du jour résolus']].filter(([,label])=>data.mode!=='quiz'||label!=='Défis du jour résolus').map(([value,label])=><section className="ps-kpi" key={label}><strong>{value}</strong><span>{label}</span></section>)}</div>
 <section className="ps-panel"><h2>Vos bonnes réponses au fil du temps</h2>{chart.length?<><svg className="ps-chart" viewBox="0 0 720 210" role="img" aria-label="Bonnes réponses par jour ou groupe de jours ; données détaillées ci-dessous">{chart.map((r,i)=><g key={r.label}><rect x={22+i*676/chart.length} y={175-145*r.correct/max} width={Math.max(2,640/chart.length)} height={145*r.correct/max||1} rx="3" fill="#708461"><title>{r.label} : {r.correct} bonnes réponses ; {r.games} parties rejointes</title></rect>{(i===0||i===chart.length-1)&&<text x={22+i*676/chart.length} y="200" fontSize="11" textAnchor={i===0?'start':'end'}>{r.label}</text>}</g>)}</svg><details><summary>Données détaillées</summary><div className="ps-scroll"><table><thead><tr><th>Jour actif</th><th>Parties rejointes</th><th>Bonnes réponses</th><th>Points</th></tr></thead><tbody>{rows.map(r=><tr key={r.day}><th>{r.day}</th><td>{n(r.games)}</td><td>{n(r.correct)}</td><td>{n(r.points)}</td></tr>)}</tbody></table></div></details></>:<p>Pas encore d’activité sur cette période. Acceptez les statistiques sur ce navigateur, puis jouez quelques manches.</p>}</section>
 {data.mode!=='words'&&<CategoryStats themes={data.themes} quiz/>}
 {data.mode!=='quiz'&&<CategoryStats themes={data.themes} quiz={false}/>}
 {data.mode!=='quiz'&&<section className="ps-panel"><h2>Le mot du jour.</h2><div className="ps-scroll"><table><thead><tr><th>Jour</th><th>Essais</th><th>Résultat</th></tr></thead><tbody>{data.daily.length?data.daily.map(d=><tr key={d.id}><th>{d.day}</th><td>{d.tries}</td><td>{d.solved_at?'Trouvé':'En cours / non résolu'}</td></tr>):<tr><td colSpan={3}>Aucun défi suivi sur cette période.</td></tr>}</tbody></table></div></section>}
 <section className="ps-panel ps-management"><h2>Gérer mon historique.</h2><p>Le retrait du consentement dans les préférences efface les statistiques de ce navigateur. Pour effacer tout l’historique statistique associé à la clé, utilisez le bouton ci-dessous après avoir importé la clé. Elle sera invalidée. Les autres appareils peuvent enregistrer de nouvelles parties tant que leur collecte reste acceptée.</p>{confirmDelete?<><p>Confirmer l’effacement des statistiques {data.hasKey?'de la clé et de ce navigateur':'de ce navigateur'} ? Les parties, scores et classements du jeu ne sont pas modifiés.</p><div className="ps-actions"><button className="ps-button" disabled={busy} onClick={erase}>Confirmer l’effacement</button><button className="ps-button" onClick={()=>setConfirmDelete(false)}>Annuler</button></div></>:<button className="ps-button" onClick={()=>setConfirmDelete(true)}>Effacer mon historique statistique…</button>}</section>
 </>:null}<p className="ps-footnote">La clé et l’historique statistique sont facultatifs. Les chiffres portent uniquement sur les parties suivies ; les imports sont des sauvegardes personnelles non certifiées. <a href="/confidentialite">Confidentialité</a></p></>;
}
