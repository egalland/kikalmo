'use client';
import {useEffect,useState} from 'react';
import {Check,Flag,RefreshCw,Search} from 'lucide-react';
import {REPORT_LABELS,type AdminReport} from '../../lib/reporting';
import {THEMES} from '../../lib/themes';
import ReportModeration from './ReportModeration';
const date=(at:number)=>new Date(at).toLocaleString('fr-FR',{timeZone:'Europe/Paris'});
const clock=(at?:number)=>at===undefined?'Heure non conservée':new Date(at).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',second:'2-digit'});
export default function ReportsPanel(){
 const [rows,setRows]=useState<AdminReport[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [filter,setFilter]=useState('all'),[search,setSearch]=useState(''),[expanded,setExpanded]=useState<string|null>(null);
 async function load(){setBusy(true);setError('');try{const r=await fetch('/api/admin/reports',{signal:AbortSignal.timeout(10000)}),d=await r.json() as {error?:string;reports:AdminReport[]};if(!r.ok)throw Error(d.error||'Signalements indisponibles.');setRows(d.reports);}catch(e){setError(e instanceof Error&&!['TypeError','TimeoutError','AbortError'].includes(e.name)?e.message:'Connexion interrompue. Actualisez les signalements.');}finally{setBusy(false)}}
 useEffect(()=>{void load();},[]);
 async function review(id:string,status:string){if(busy)return;setBusy(true);setError('');setNotice('');try{const r=await fetch('/api/admin/reports',{method:'POST',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},body:JSON.stringify({id,status})}),d=await r.json() as {error?:string};if(!r.ok)throw Error(d.error||'Mise à jour impossible.');setRows(rows=>rows.map(row=>row.id===id?{...row,status}:row));setNotice(status==='reviewed'?'Signalement marqué examiné.':'Signalement rouvert.');}catch(e){setError(e instanceof Error&&!['TypeError','TimeoutError','AbortError'].includes(e.name)?e.message:'Connexion interrompue. Réessayez la mise à jour.');}finally{setBusy(false)}}
 const count=rows.filter(r=>r.status==='open').length,needle=search.trim().toLocaleLowerCase('fr');
 const shown=rows.filter(r=>(filter==='all'||r.status===filter)&&(!needle||[r.reporter.name,r.subject?.name,r.subject?.text,r.question?.answer,r.detail,r.room,REPORT_LABELS[r.reason]].join(' ').toLocaleLowerCase('fr').includes(needle)));
 return <section className="reports-panel" aria-labelledby="reports-title">
  <header className="reports-heading"><div><p className="stats-eyebrow">MODÉRATION</p><h1 id="reports-title"><Flag size={25} aria-hidden="true"/>Signalements</h1><p>{count} à examiner · {rows.length-count} examinés</p></div><button type="button" className="stats-btn quiet" disabled={busy} onClick={()=>void load()}><RefreshCw size={15} aria-hidden="true"/>Actualiser</button></header>
  <div className="reports-toolbar"><div role="group" aria-label="État des signalements">{[['all','Tous'],['open','À examiner'],['reviewed','Examinés']].map(([value,label])=><button type="button" key={value} className="stats-btn quiet" aria-pressed={filter===value} onClick={()=>setFilter(value)}>{label}</button>)}</div><label><Search size={16} aria-hidden="true"/><span className="sr-only">Rechercher un joueur ou un contenu</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Joueur, message, motif…"/></label></div>
  {error&&<p className="stats-error" role="alert">{error}</p>}{notice&&<p className="reports-notice" role="status">{notice}</p>}{busy&&<p role="status">Chargement…</p>}
  {!shown.length&&!busy&&!error&&<p className="stats-panel">{rows.length?'Aucun signalement ne correspond aux filtres.':'Aucun signalement.'}</p>}
  <div className="reports-list">{shown.map(r=>{
   const room=THEMES.find(t=>t.id===r.room)?.label||r.room,opened=expanded===r.id,contextId='report-context-'+r.id;
   return <article key={r.id} className={'report-card stats-panel'+(r.status==='reviewed'?' is-reviewed':'')}>
    <header><div><span className={'report-state '+r.status}>{r.status==='reviewed'?<><Check size={13} aria-hidden="true"/>Examiné</>:'À examiner'}</span><time dateTime={new Date(r.created_at).toISOString()} title="Heure de Paris">{date(r.created_at)}</time></div><span>{r.kind==='question'?'Question':'Discussion'} · {room}{r.game?.round?` · Manche ${r.subject?.round||r.game.round}`:''}</span></header>
    <div className="report-people"><div><small>Signalé par</small><strong>{r.reporter.name}</strong>{r.reporter.key&&<span className="report-player-key" title="Repère du joueur pour distinguer les pseudos identiques">#{r.reporter.key}</span>}{r.reporter.source==='profile'&&<em>Pseudo du profil actuel</em>}</div>{r.subject&&<div><small>Auteur du message</small><strong>{r.subject.name}</strong>{r.subject.player&&<span className="report-player-key">#{r.subject.player}</span>}</div>}<div><small>Motif</small><strong>{REPORT_LABELS[r.reason]||r.reason}</strong></div></div>
    {r.subject&&<blockquote className="report-subject"><small>Message signalé · {clock(r.subject.at)}</small><p>{r.subject.text}</p></blockquote>}
    {r.question&&<blockquote className="report-subject"><small>Question signalée</small><strong>{r.question.answer}</strong>{r.question.masked&&<p>{r.question.masked}</p>}{r.question.hint&&<p>Indice : {r.question.hint}</p>}</blockquote>}
    {r.detail&&<p className="report-detail"><strong>Précision du joueur</strong>{r.detail}</p>}
    <footer><button type="button" className="stats-btn quiet" aria-expanded={opened} aria-controls={contextId} onClick={()=>setExpanded(opened?null:r.id)}>{opened?'Masquer le contexte':`Voir le contexte (${r.messages.length} message${r.messages.length>1?'s':''})`}</button><button type="button" className="stats-btn" disabled={busy} onClick={()=>void review(r.id,r.status==='open'?'reviewed':'open')}>{r.status==='open'?'Marquer examiné':'Rouvrir'}</button></footer>
    {opened&&<section id={contextId} className="report-history" aria-label="Contexte du signalement"><h2>Messages autour du signalement</h2><p className="report-context-note">{r.capture==='snapshot'?'Échanges visibles par le joueur, conservés au moment du signalement.':r.capture==='partial'?'Contexte ancien partiel : seuls les messages conservés dans les signalements ont pu être retrouvés.':'Ancien signalement : les échanges autour du message n’avaient pas été conservés.'}</p>{r.messages.length?<ol>{r.messages.map((m,i)=><li key={m.id||i} className={m.id===r.subject?.id?'is-target':m.player===r.reporter.key?'is-reporter':undefined}><div><strong>{m.name}</strong>{m.id===r.subject?.id?<b>Message signalé</b>:m.player===r.reporter.key?<small>Auteur du signalement</small>:null}<time dateTime={m.at?new Date(m.at).toISOString():undefined}>{clock(m.at)}</time>{m.round&&<small>M{m.round}</small>}{m.private&&<small>Entre gagnants</small>}</div><p>{m.text}</p></li>)}</ol>:<p>Aucun échange conservé pour ce signalement.</p>}</section>}
    {r.subject&&<ReportModeration reportId={r.id} name={r.subject.name} available={!!r.moderation?.available} actions={r.moderation?.actions||[]} onSaved={load}/>}
   </article>;
  })}</div>
  <p className="reports-retention">200 signalements les plus récents · conservation de 90 jours · aucune sanction automatique.</p>
 </section>;
}
