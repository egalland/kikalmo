'use client';
import {useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Search,X} from 'lucide-react';
import './accounts.css';

type Player={name:string;code:string|null;created:number;version:string|null;available:number;coins:number;stars:number;purchases:number};
const pageSize=25;
const status=(p:Player)=>!p.version?'Invité':p.available?'Clé disponible':'Clé historique';
const number=(value:number)=>value.toLocaleString('fr-FR');

function RevealedKey({version,hide}:{version:string;hide:()=>void}){
  const [key,setKey]=useState(''),[failed,setFailed]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const res=await fetch('/api/admin/accounts',{method:'POST',signal:controller.signal,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'reveal',version})});
      if(!res.ok)throw Error();
      const data=await res.json();
      if(!controller.signal.aborted)setKey(data.key);
    }
    load().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[version]);
  return <div className="kk-inline-key">{key?<input aria-label="Clé privée du compte" readOnly value={key} onFocus={e=>e.target.select()}/>:<span role="status">{failed?'Clé indisponible.':'Chargement…'}</span>}
    <button type="button" className="kk-player" onClick={hide}>Masquer</button></div>;
}

function AccountDialog({player,onClose,onReplace}:{player:Player;onClose:()=>void;onReplace:(p:Player)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [key,setKey]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{const d=dialog.current!;d.showModal();return ()=>d.close();},[]);
  async function retrieve(action:'replace'|'reveal'){
    if(!player.version||busy)return;
    if(action==='replace'&&!window.confirm('Remplacer la clé de '+player.name+' et déconnecter ses appareils ?'))return;
    setBusy(true);setKey('');setMessage('');
    try{
      const res=await fetch('/api/admin/accounts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,version:player.version})});
      const data=await res.json();
      if(!res.ok)throw Error(data.error||'Action indisponible.');
      if(data.version)onReplace({...player,version:data.version,available:1});
      setKey(data.key);
    }catch(e){setMessage(e instanceof Error?e.message:'Action indisponible.');}finally{setBusy(false);}
  }
  return <dialog className="kk-account-dialog" ref={dialog} aria-labelledby="kk-player-name" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <header><div><small>Fiche joueur</small><h2 id="kk-player-name">{player.name}</h2>{player.code&&<small>Code ami · <code>{player.code}</code></small>}</div>
    <button className="kk-icon" aria-label="Fermer la fiche" disabled={busy} onClick={onClose}><X size={19}/></button></header>
    <dl>{[[player.coins,'Pièces'],[player.stars,'Étoiles'],[player.purchases,'Articles acquis']].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{number(Number(value))}</dd></div>)}</dl>
    <h3>Clé du compte</h3><p>{!player.version?'Profil invité sans clé associée.':player.available?'La clé permet au joueur de reprendre sa progression.':'Seule l’empreinte de l’ancienne clé est disponible. Tu peux en émettre une nouvelle pour ce compte.'}</p>
    {key&&<label>Clé privée<input readOnly value={key} onFocus={e=>e.target.select()}/></label>}
    <footer>{player.version&&<>{!!player.available&&(key?<button className="stats-btn quiet" onClick={()=>setKey('')}>Masquer la clé</button>:<button className="stats-btn" disabled={busy} onClick={()=>retrieve('reveal')}>Afficher la clé</button>)}<button className="stats-btn quiet" disabled={busy} onClick={()=>retrieve('replace')}>Remplacer la clé</button></>}</footer>
    {message&&<p role="alert">{message}</p>}
  </dialog>;
}

export default function AccountsPanel(){
  const [input,setInput]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState(''),[page,setPage]=useState(1);
  const [rows,setRows]=useState<Player[]>([]),[total,setTotal]=useState(0),[selected,select]=useState<Player|null>(null);
  const [visibleKey,showKey]=useState<string|null>(null);
  const [loading,setLoading]=useState(true),[error,setError]=useState(false),[revision,refresh]=useState(0);
  useEffect(()=>{
    const timer=setTimeout(()=>{setQuery(input.trim());setPage(1);},240);
    return ()=>clearTimeout(timer);
  },[input]);
  useEffect(()=>{
    const controller=new AbortController();
    showKey(null);setLoading(true);setError(false);
    (async()=>{
      const offset=(page-1)*pageSize;
      const params=new URLSearchParams({q:query,filter,offset:String(offset),limit:String(pageSize)});
      const res=await fetch('/api/admin/accounts?'+params,{signal:controller.signal,cache:'no-store'});
      if(!res.ok)throw Error();
      const data=await res.json();if(controller.signal.aborted)return;
      const pages=Math.max(1,Math.ceil(data.total/pageSize));
      if(page>pages){setPage(pages);return;}
      setRows(data.rows);setTotal(data.total);setLoading(false);
    })().catch(()=>{if(!controller.signal.aborted){setError(true);setLoading(false);}});
    return ()=>controller.abort();
  },[query,filter,page,revision]);
  const pages=Math.max(1,Math.ceil(total/pageSize));
  return <section className="stats-panel kk-directory"><h2>Comptes et clés</h2>
    <div className="kk-tools"><label>Rechercher<div className="kk-search"><Search size={17}/><input type="search" placeholder="Pseudo ou code ami" value={input} maxLength={100} onChange={e=>setInput(e.target.value)}/></div></label>
    <label>Statut<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>
    <option value="">Tous les profils</option><option value="linked">Comptes liés</option><option value="stored">Clés disponibles</option><option value="historical">Clés historiques</option><option value="guest">Invités</option></select></label></div>
    {loading||error||!rows.length?<div className="kk-empty" role="status">{loading?'Recherche en cours…':error?<><p>Impossible de charger les profils.</p><button className="stats-btn quiet" onClick={()=>refresh(n=>n+1)}>Réessayer</button></>:'Aucun profil ne correspond à la recherche.'}</div>:
    <><div className="kk-table-scroll"><table><thead><tr><th scope="col">Joueur</th><th scope="col">Clé de compte</th><th scope="col">Statut</th></tr></thead>
    <tbody>{rows.map(p=><tr key={p.version||p.code}><td><button className="kk-player" onClick={()=>{showKey(null);select(p);}}>{p.name}<ChevronRight size={14} aria-hidden="true"/></button></td><td>{!p.version?'Aucune clé':!p.available?<button type="button" className="kk-player" onClick={()=>{showKey(null);select(p);}}>Récupération…</button>:visibleKey===p.version?<RevealedKey key={p.version} version={p.version} hide={()=>showKey(null)}/>:<button type="button" className="kk-player" onClick={()=>showKey(p.version)}>Afficher la clé</button>}</td><td><span className={'kk-state '+(!p.version?'guest':p.available?'stored':'historical')}>{status(p)}</span></td></tr>)}</tbody></table></div>
    <footer className="kk-pager"><span>{number((page-1)*pageSize+1)}–{number(Math.min(page*pageSize,total))} sur <strong>{number(total)}</strong></span>
    <nav aria-label="Pages des comptes"><button className="kk-icon" disabled={page===1} aria-label="Page précédente" onClick={()=>setPage(n=>n-1)}><ChevronLeft size={18}/></button>
    <label>Page <select aria-label="Aller à la page" value={page} onChange={e=>setPage(Number(e.target.value))}>{Array.from({length:pages},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select> / {pages}</label>
    <button className="kk-icon" disabled={page===pages} aria-label="Page suivante" onClick={()=>setPage(n=>n+1)}><ChevronRight size={18}/></button></nav></footer></>}
    {selected&&<AccountDialog player={selected} onReplace={select} onClose={()=>{select(null);refresh(n=>n+1);}}/>}
  </section>;
}
