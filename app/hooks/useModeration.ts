'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {EMPTY_MODERATION,type ModerationState} from '../../lib/moderation-shared';
export default function useModeration(ready:boolean,identity:string){
 const [state,setState]=useState<ModerationState>(EMPTY_MODERATION),[error,setError]=useState(''),[busy,setBusy]=useState(false),generation=useRef(0);
 const refresh=useCallback(async()=>{const mine=generation.current;const r=await fetch('/api/moderation',{signal:AbortSignal.timeout(8000)});if(!r.ok)return;const data=await r.json() as ModerationState;if(mine===generation.current)setState(data);},[]);
 useEffect(()=>{generation.current++;setState(EMPTY_MODERATION);if(!ready)return;const load=()=>{if(!document.hidden)void refresh().catch(()=>{});};load();const timer=setInterval(load,15000);document.addEventListener('visibilitychange',load);return()=>{generation.current++;clearInterval(timer);document.removeEventListener('visibilitychange',load);};},[ready,identity,refresh]);
 async function acknowledge(id:string){if(busy)return;setBusy(true);setError('');try{const r=await fetch('/api/moderation',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({id})}),d=await r.json() as {error?:string};if(!r.ok)throw Error(d.error||'Confirmation impossible.');await refresh();}catch{setError('Confirmation non enregistrée. Réessayez.');}finally{setBusy(false);}}
 return{state,receive:setState,refresh,acknowledge,error,busy};
}
export type ModerationController=ReturnType<typeof useModeration>;
