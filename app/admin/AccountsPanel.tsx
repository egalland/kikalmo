'use client';
import {useEffect,useState} from 'react';

type Player={name:string;code:string|null;created:number;version:string|null;available:number;coins:number;stars:number;purchases:number};
export default function AccountsPanel(){
  const [input,setInput]=useState(''),[query,setQuery]=useState(''),[offset,setOffset]=useState(0);
  const [rows,setRows]=useState<Player[]>([]),[more,setMore]=useState(false),[selected,select]=useState<Player|null>(null);
  const [key,setKey]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[revision,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    select(null);setKey('');setRows([]);setMore(false);setMessage('Chargement…');
    (async()=>{
      const res=await fetch('/api/admin/accounts?'+new URLSearchParams({q:query,offset:String(offset)}),{signal:controller.signal,cache:'no-store'});
      if(!res.ok)throw Error();
      const data=await res.json();
      setRows(data.rows);setMore(data.more);setMessage(data.rows.length?'':'Aucun profil trouvé.');
    })().catch(()=>{if(!controller.signal.aborted)setMessage('Recherche indisponible.');});
    return ()=>controller.abort();
  },[query,offset,revision]);
  async function retrieve(action:'replace'|'reveal'){
    if(!selected||busy)return;
    if(action==='replace'&&!window.confirm('Remplacer la clé de '+selected.name+' et déconnecter ses appareils ?'))return;
    setBusy(true);setKey('');setMessage('');
    try{
      const res=await fetch('/api/admin/accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,version:selected.version})});
      const data=await res.json();if(!res.ok)throw Error(data.error);
      setKey(data.key);
      if(data.version){const next={...selected,version:data.version,available:1};select(next);setRows(list=>list.map(p=>p.version===selected.version?next:p));}
    }catch(e){setMessage(e instanceof Error?e.message:'Action indisponible.');}finally{setBusy(false);}
  }
  return <section className="stats-panel" style={{padding:20}}><h2>Comptes et clés</h2>
    <form onSubmit={e=>{e.preventDefault();setQuery(input.trim());setOffset(0);refresh(n=>n+1);}}>
    <label>Pseudo ou code ami <input value={input} onChange={e=>setInput(e.target.value)}/></label> <button className="stats-btn" disabled={busy}>Rechercher</button></form>
    <p role="status">{message}</p>
    {rows.map((p,i)=><p key={p.version||p.code||i}><button className="stats-btn" disabled={busy} onClick={()=>{select(p);setKey('');setMessage('');}}>{p.name} · {p.code||'Sans code ami'}</button> {p.version?'Compte lié':'Profil invité'}</p>)}
    {offset>0&&<button disabled={busy} onClick={()=>setOffset(n=>n-50)}>Précédent</button>} {more&&<button disabled={busy} onClick={()=>setOffset(n=>n+50)}>Suivant</button>}
    {selected&&<article><h3>{selected.name}</h3><p>{selected.code} · {selected.coins} pièces · {selected.stars} étoiles · {selected.purchases} articles acquis</p>
      {selected.version?<><p>{selected.available?'Clé conservée dans le coffre.':'Compte historique. Tu peux émettre une clé pour sa progression existante.'}</p>
      {!!selected.available&&<button className="stats-btn" disabled={busy} onClick={()=>retrieve('reveal')}>Afficher la clé</button>} <button disabled={busy} onClick={()=>retrieve('replace')}>Remplacer la clé</button></>:<p>Ce profil jouait en invité. Aucune clé de compte associée.</p>}
      {key&&<p><label>Clé privée de {selected.name} <input readOnly value={key} onFocus={e=>e.target.select()}/></label> <button onClick={()=>setKey('')}>Masquer</button></p>}
    </article>}</section>;
}
