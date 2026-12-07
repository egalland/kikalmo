'use client';
import {useId,useState} from 'react';
import {COSMETICS,type Wallet} from '../../lib/cosmetics';
export default function GiftCodeEntry({wallet,onWallet,initialCode='',signInHref='/compte',confirmOnly=false}:{wallet:Pick<Wallet,'accountConnected'>|null;onWallet:(w:Wallet)=>void;initialCode?:string;signInHref?:string;confirmOnly?:boolean}){
 const id=useId();
 const [code,setCode]=useState(initialCode),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function redeem(){if(busy||!code.trim()||!wallet?.accountConnected)return;setBusy(true);setError('');setNotice('');try{const r=await fetch('/api/gifts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});const d=await r.json() as Wallet&{error?:string;reward?:{room:number;daily:number;skins:number[]}};if(!r.ok)throw Error(d.error||'Code non validé.');onWallet(d);window.dispatchEvent(new Event('kikalmo-wallet-updated'));setCode('');const reward=d.reward!;setNotice('Cadeau reçu : '+[reward.room?reward.room+' pièces de laine':'',reward.daily?reward.daily+' étoiles de laine':'',...reward.skins.map(id=>COSMETICS.find(c=>c.id===id)?.name||'Cosmétique')].filter(Boolean).join(' · ')+(reward.skins.length?'. Les cosmétiques sont dans Mon personnage.':'.'));}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 if(confirmOnly)return <div className="gift-code-confirmation">
  {code&&wallet?.accountConnected&&<button type="button" className="primary" disabled={busy} onClick={()=>void redeem()}>{busy?'Validation…':'Recevoir le cadeau'}</button>}
  {code&&wallet&&!wallet.accountConnected&&<a href={signInHref}>Connecter mon compte pour recevoir le cadeau</a>}
  {error&&<p className="notice error" role="alert">{error}</p>}
  {notice&&<p className="notice" role="status">{notice}</p>}
 </div>;
 return <section className="gift-code-entry" aria-labelledby={id+'-title'}><div><h4 id={id+'-title'}>Un code cadeau ?</h4><p>Une seule utilisation par compte.</p></div><div className="gift-code-controls"><label htmlFor={id+'-code'}>Code cadeau</label><div><input id={id+'-code'} value={code} maxLength={40} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="Ex. KIKALMO-CADEAU" onChange={e=>setCode(e.target.value.toUpperCase())} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(wallet?.accountConnected)void redeem();}}}/><button type="button" className="primary" disabled={busy||!code.trim()||!wallet?.accountConnected} onClick={()=>void redeem()}>{busy?'Vérification…':'Utiliser le code'}</button></div>{wallet&&!wallet.accountConnected&&<p><a href={signInHref}>Connecter mon compte</a> pour recevoir le cadeau.</p>}</div>{error&&<p className="notice error" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}</section>;
}
