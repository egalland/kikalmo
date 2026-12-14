'use client';
import {useRef,useState} from 'react';
type VoteStatus={votes:number;required:number;total:number;voted:boolean};
export default function SkipWait({status,onVote}:{status:VoteStatus;onVote:()=>Promise<void>}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const locked=useRef(false);
 async function vote(){if(locked.current||status.voted)return;locked.current=true;setBusy(true);setError('');try{await onVote();}catch(e){setError(e instanceof Error?e.message:'Vote non enregistré. Réessaie.');}finally{locked.current=false;setBusy(false);}}
 const solo=status.total===1;
 return <div className="skip-wait" data-solo={solo||undefined}>
  <button type="button" className="primary" disabled={busy||status.voted} onClick={()=>void vote()}>
   {busy?'Envoi…':status.voted?'Vote enregistré':solo?'Rejouer':'Voter pour rejouer'}
  </button>
  {!solo&&<p role="status">{status.votes} / {status.required} votes</p>}
  {error&&<p className="error" role="alert">{error}</p>}
 </div>;
}
