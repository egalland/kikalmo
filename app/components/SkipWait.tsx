'use client';
import {useRef,useState} from 'react';
type VoteStatus={votes:number;required:number;total:number;voted:boolean};
export default function SkipWait({status,onVote}:{status:VoteStatus;onVote:()=>Promise<void>}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const locked=useRef(false);
 async function vote(){if(locked.current||status.voted)return;locked.current=true;setBusy(true);setError('');try{await onVote();}catch(e){setError(e instanceof Error?e.message:'Vote non enregistré. Réessaie.');}finally{locked.current=false;setBusy(false);}}
 return <div className="skip-wait"><button type="button" className="primary" disabled={busy||status.voted} onClick={()=>void vote()}>{busy?'Vote en cours…':status.voted?'✓ Vote enregistré':'Passer l’attente'}</button><p role="status" aria-live="polite">{status.votes} / {status.required} vote{status.required>1?'s':''} nécessaire{status.required>1?'s':''} · {status.total} joueur{status.total>1?'s':''} présent{status.total>1?'s':''}</p><small>La majorité lance la prochaine partie.</small>{error&&<p className="error" role="alert">{error}</p>}</div>;
}
