'use client';
import {useEffect,useState} from 'react';
type Archive={page:number;pages:number;total:number;answers:{name:string;attempt:number;text:string;result:string;at:number|null}[]};
export default function DailyAnswers({day}:{day:string}){
 const [open,setOpen]=useState(false),[page,setPage]=useState(1),[data,setData]=useState<Archive|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{if(!open)return;const controller=new AbortController();setBusy(true);setError('');
  fetch(`/api/admin/daily-answers?day=${day}&page=${page}`,{signal:controller.signal}).then(async r=>{const body=await r.json() as Archive & {error?:string};if(!r.ok)throw Error(body.error||'Chargement impossible.');if(!controller.signal.aborted)setData(body);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
  return()=>controller.abort();
 },[day,page,open,retry]);
 return <details className="stats-daily-answers" onToggle={e=>setOpen(e.currentTarget.open)}><summary>Réponses des joueurs</summary>{open&&<>
 {busy?<p role="status">Chargement…</p>:error?<p role="alert">{error} <button type="button" className="stats-btn quiet" onClick={()=>setRetry(r=>r+1)}>Réessayer</button></p>:data&&<>
 <p>{data.total.toLocaleString('fr-FR')} proposition{data.total>1?'s':''} · historique conservé 30 jours</p>
 {data.answers.length?<><ol start={(data.page-1)*50+1}>{data.answers.map((a,i)=><li key={i}><strong>{a.name}</strong> · essai {a.attempt}<br/><span>{a.text}</span><small>{a.result==='correct'?'Trouvé':a.result==='close'?'Proche':'Incorrect'}{typeof a.at==='number'&&Number.isFinite(a.at)?' · '+new Date(a.at).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'}):''}</small></li>)}</ol><div className="stats-pager"><button type="button" className="stats-btn quiet" disabled={data.page<=1} onClick={()=>setPage(data.page-1)}>Précédent</button><span>{data.page} / {data.pages}</span><button type="button" className="stats-btn quiet" disabled={data.page>=data.pages} onClick={()=>setPage(data.page+1)}>Suivant</button></div></>:<p>Aucune proposition conservée pour cette journée.</p>}
 </>}
 </>}</details>;
}
