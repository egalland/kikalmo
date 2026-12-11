'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Check,Flag,X} from 'lucide-react';
import {REPORT_LABELS} from '../../lib/reporting';

type ReportSubject = {
 room:string;
 game?:string;
 round?:number;
 message?:string;
 history?:boolean;
 target?:{name:string;text:string};
};
type Props = ReportSubject & {compact?:boolean;showTrigger?:boolean};
const subjectKey = ({room,game,round,message}:ReportSubject) => JSON.stringify([room,game,round,message]);

export default function ReportControl({compact=false,showTrigger=true,...subject}:Props){
 const [draft,setDraft]=useState<ReportSubject|null>(null);
 const [reason,setReason]=useState('error'),[detail,setDetail]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[sentKey,setSentKey]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),id=useId();
 const sent=sentKey===subjectKey(subject);
 useEffect(()=>{if(draft&&!dialog.current?.open)dialog.current?.showModal();},[draft]);

 function open(){
  if(sent)return;
  setDraft(subject);
  setReason(subject.message?'harassment':'error');
  setDetail('');
  setError('');
 }
 function dismiss(){
  dialog.current?.close();
  setDraft(null);
  requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));
 }
 function close(){if(!busy)dismiss();}
 async function send(e:React.FormEvent){
  e.preventDefault();
  if(!draft||busy)return;
  setBusy(true);
  setError('');
  const {room,game,round,message,history}=draft;
  try{
   const response=await fetch('/api/reports',{
    method:'POST',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json'},
    body:JSON.stringify({kind:message?'message':'question',room,game,round,message,reason,detail,...(history?{history:true}:{})}),
   });
   const result=await response.json() as {error?:string};
   if(!response.ok)throw Error(result.error||'Signalement impossible. Réessayez.');
   setSentKey(subjectKey(draft));
   dismiss();
  }catch(e){
   setError(e instanceof Error&&!['TypeError','TimeoutError','AbortError'].includes(e.name)?e.message:'Connexion interrompue. Réessayez, votre précision est conservée.');
  }finally{setBusy(false);}
 }
 const title=sent?'Signalement envoyé':subject.message?'Signaler ce message':subject.history?'Signaler la question de la manche '+subject.round:'Signaler cette question';
 return <div className={'report-control'+(compact?' report-control-compact':'')+(subject.history?' report-control-history':'')}>
  {showTrigger&&<button ref={trigger} className={'report-flag'+(sent?' is-sent':'')} type="button" title={title} aria-label={title} aria-haspopup="dialog" aria-disabled={sent} onClick={open}>{sent?<Check size={15} aria-hidden="true"/>:<Flag size={15} aria-hidden="true"/>}{subject.history&&<span>{sent?'Envoyé':'Signaler'}</span>}</button>}
  <span className="sr-only" role="status">{sentKey?'Signalement enregistré pour examen.':''}</span>
  {draft&&typeof document!=='undefined'&&createPortal(<dialog ref={dialog} className="report-dialog" aria-labelledby={id+'-title'} aria-describedby={id+'-info'} onCancel={e=>{e.preventDefault();close();}} onClose={()=>setDraft(null)} onClick={e=>{if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();}}}>
   <header><h2 id={id+'-title'}><Flag size={18} aria-hidden="true"/>{draft.message?'Signaler un message':'Signaler la manche '+draft.round}</h2><button type="button" className="report-close" aria-label="Fermer le signalement" disabled={busy} onClick={close}><X size={19} aria-hidden="true"/></button></header>
   {draft.target&&<blockquote><strong>{draft.target.name}</strong><p>{draft.target.text}</p></blockquote>}
   <form onSubmit={send}>
    <label>Motif<select value={reason} onChange={e=>setReason(e.target.value)} disabled={busy}>{(draft.message?['harassment','abuse','spam']:['error','category','variant','difficulty','hint']).map(value=><option key={value} value={value}>{REPORT_LABELS[value]}</option>)}</select></label>
    <label>Précision facultative<textarea value={detail} onChange={e=>setDetail(e.target.value)} maxLength={500} rows={3} placeholder="Ce qui s’est passé…" disabled={busy}/></label>
    <p id={id+'-info'} className="report-info">{draft.history?'La modération recevra votre pseudo, la date de la partie, le salon, la question et sa solution.':'Votre pseudo, le contenu visé et les échanges visibles autour seront transmis à la modération.'} Le signalement est conservé jusqu’à 90 jours.</p>
    {error&&<p className="report-error" role="alert">{error}</p>}
    <footer><button type="button" className="report-cancel" disabled={busy} onClick={close}>Annuler</button><button type="submit" className="report-send" disabled={busy}>{busy?'Envoi…':'Envoyer le signalement'}</button></footer>
   </form>
  </dialog>,document.body)}
 </div>;
}
