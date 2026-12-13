'use client';
import {useEffect,useState} from 'react';
import {useAccount} from '../components/AccountProvider';
import Avatar from '../components/Avatar';
import ProfileEditor from '../components/ProfileEditor';
import AnimatedLogo from '../components/AnimatedLogo';
import {CurrencyAmount} from '../components/Currency';
import {giftCodeFromHash,giftPath} from '../../lib/gift-links';
import {CURRENT_ORIGIN} from '../../lib/profile-transfer';
import type {Wallet} from '../../lib/cosmetics';
export default function AccountPage(){
 const account=useAccount(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[legacyKey,setLegacyKey]=useState(''),[keyIn,setKeyIn]=useState(''),[exported,setExported]=useState<{scope:string;key:string}|null>(null),[reveal,setReveal]=useState(false),[editing,setEditing]=useState(false),[confirm,setConfirm]=useState(false),[balance,setBalance]=useState<{scope:string;wallet:Wallet}|null>(null);
 const [gift,setGift]=useState({code:'',card:''});
 const [transferred,setTransferred]=useState(()=>typeof location!=='undefined'&&location.origin===CURRENT_ORIGIN&&new URLSearchParams(location.search).get('transfert')==='ok');
 const {transferLink}=account;
 useEffect(()=>{
  if(!account.ready)return;
  const url=new URL(location.href);
  if(url.hash==='#cle')document.getElementById('cle')?.scrollIntoView();
  if(url.searchParams.get('transfert')!=='ok')return;
  url.searchParams.delete('transfert');
  history.replaceState(history.state,'',url);
 },[account.ready,account.connected]);
 useEffect(()=>{setGift({code:giftCodeFromHash(window.location.hash),card:new URLSearchParams(window.location.search).get('carte')??''});},[]);
 const scope=account.scope||'guest';
 const wallet=balance?.scope===scope?balance.wallet:null;
 const keyOut=exported?.scope===scope?exported.key:'';
 useEffect(()=>{
  if(!account.ready)return;
  const abort=new AbortController();
  void fetch('/api/economy',{signal:abort.signal}).then(r=>r.ok?r.json() as Promise<Wallet>:null).then(d=>{if(d&&!abort.signal.aborted)setBalance({scope,wallet:d});}).catch(()=>{});
  return()=>abort.abort();
 },[account.ready,scope]);
 async function act(action:string){if(busy)return;setBusy(true);setTransferred(false);setError('');setNotice('');try{const d=await account.act(action,{...(action==='create'?{profile:account.profile,...(legacyKey.trim()?{key:legacyKey.trim()}: {})}:{}),...(action==='import'?{key:keyIn}:{})});setKeyIn('');setLegacyKey('');if(d.key&&d.scope){setExported({key:d.key,scope:d.scope});setReveal(false);}if(action==='logout'){setExported(null);setConfirm(false);}if(action==='rotate')setConfirm(false);setNotice(action==='import'?'Votre compte est récupéré. Votre personnage et votre progression sont disponibles.':action==='create'?'Votre progression est liée au compte. Conservez votre clé privée.':action==='rotate'?'Nouvelle clé créée. Les autres appareils ont été déconnectés.':action==='logout'?'Cet appareil est déconnecté.':'Clé prête à être sauvegardée.');}catch(e){setError(e instanceof Error?e.message:'Opération impossible.');}finally{setBusy(false);}}
 function download(){const url=URL.createObjectURL(new Blob([keyOut+'\n'],{type:'text/plain'})),a=document.createElement('a');a.href=url;a.download='Kikalmo_cle_compte_privee.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
 return <main className="account-page"><header><a href="/" aria-label="Kikalmo, retour au jeu"><AnimatedLogo/></a><a href="/" className="text-button">← Retour au jeu</a></header><h1>Mon compte</h1><p className="account-intro">Un personnage, une progression, sur tous vos appareils.</p>
 {!account.ready?<p role="status">Chargement du compte…</p>:<>
 {transferred&&(account.connected
  ?<p role="status" className="notice transfer-success">Profil retrouvé ! Votre personnage et votre progression sont disponibles sur Kikalmo.fr.</p>
  :<p role="alert" className="notice error">La connexion au profil transféré n’a pas pu être confirmée. Vérifiez que les cookies sont autorisés et réessayez.</p>)}
 {transferLink&&!busy&&<section className="account-card transfer-entry">
  <div>
   <h2>{transferLink.href==='/transfert'?'Vous jouiez sur l’ancienne adresse ?':'Kikalmo change d’adresse'}</h2>
   <p>{transferLink.href==='/transfert'?'Retrouvez votre personnage sans saisir de clé depuis le navigateur où vous jouiez. Votre progression invitée reste séparée.':'Gardez votre personnage et votre progression sur Kikalmo.fr. Vous pourrez confirmer votre profil avant le transfert.'}</p>
  </div>
  <div className="account-actions"><a className="primary" href={transferLink.href}>{transferLink.label}</a></div>
 </section>}
 {account.profile&&<section className="account-character"><Avatar value={account.profile.avatar} label={account.profile.name}/><div><h2>{account.profile.name}</h2><p>{account.connected?'Personnage enregistré sur votre compte.':'Personnage invité sur cet appareil.'}</p>{wallet&&<div className="account-balances"><CurrencyAmount amount={wallet.room} currency="room"/><CurrencyAmount amount={wallet.daily} currency="daily"/></div>}<button type="button" disabled={busy} onClick={()=>setEditing(true)}>Modifier mon personnage</button></div></section>}
 {account.connected?<section className="account-card"><h2>Votre progression vous suit</h2><p>L’administration peut consulter ou remplacer votre clé pour vous aider à récupérer votre compte.</p><p>Personnage, pièces, étoiles, achats, amis, blocages, messages et défi du jour sont partagés entre vos appareils. Les statistiques restent facultatives.</p><p>{account.devices} appareil{account.devices>1?'s':''} connecté{account.devices>1?'s':''}.</p><div className="account-actions"><button disabled={busy} onClick={()=>void act('export')}>Sauvegarder ma clé</button><a href="/statistiques">Mon activité</a><button disabled={busy} onClick={()=>void act('logout')}>Déconnecter cet appareil</button></div><details><summary>Renouveler ma clé privée</summary><p>La nouvelle clé remplace l’ancienne et déconnecte les autres appareils. Vos données sont conservées.</p>{!confirm?<button disabled={busy} onClick={()=>setConfirm(true)}>Renouveler la clé…</button>:<div className="account-actions"><button disabled={busy} onClick={()=>void act('rotate')}>Confirmer le renouvellement</button><button disabled={busy} onClick={()=>setConfirm(false)}>Annuler</button></div>}</details></section>:<section className="account-card"><h2>Lier mon personnage</h2><p>Conservez votre personnage, vos monnaies et vos achats actuels. Votre code ami et vos relations restent les mêmes.</p><p>Si une clé de statistiques est déjà présente ici, elle sera liée à ce compte. Faites cette première association sur l’appareil qui possède votre progression.</p><details><summary>Utiliser une ancienne clé de statistiques</summary><label htmlFor="account-legacy-key">Clé privée déjà sauvegardée</label><input id="account-legacy-key" type="password" value={legacyKey} onChange={e=>setLegacyKey(e.target.value)} maxLength={80} autoComplete="off" spellCheck={false} placeholder="KK1_…"/></details>{account.profile?<button className="primary" disabled={busy||!!account.error} onClick={()=>void act('create')}>Lier mon personnage et obtenir ma clé</button>:<button className="primary" disabled={busy} onClick={()=>setEditing(true)}>Créer mon personnage</button>}</section>}
 {keyOut&&<section className="account-card account-secret"><h2>Votre clé privée</h2><p>Elle donne accès à votre compte. Gardez-la pour vous et conservez-en une copie : aucune récupération par e-mail n’est prévue.</p><label htmlFor="account-key-out">Clé du compte</label><input id="account-key-out" type={reveal?'text':'password'} readOnly value={keyOut} autoComplete="off" spellCheck={false}/><div className="account-actions"><button onClick={()=>setReveal(v=>!v)}>{reveal?'Masquer':'Afficher'}</button><button onClick={async()=>{try{await navigator.clipboard.writeText(keyOut);setNotice('Clé copiée.');}catch{setError('Sélectionnez la clé pour la copier.');}}}>Copier</button><button onClick={download}>Télécharger ma clé</button><button onClick={()=>setExported(null)}>Fermer</button></div></section>}
 <section id="cle" className="account-card"><h2>{account.connected?'Ouvrir un autre compte':'Récupérer mon compte'}</h2><p>Collez la clé privée créée sur votre appareil d’origine. La récupération ouvre ce compte ; elle ne fusionne pas deux progressions. Sauvegardez d’abord la clé du compte actuel s’il contient des données à conserver.</p><form onSubmit={e=>{e.preventDefault();void act('import')}}><label htmlFor="account-key-in">Clé privée</label><input id="account-key-in" type="password" value={keyIn} onChange={e=>setKeyIn(e.target.value)} placeholder="KK1_…" maxLength={80} autoComplete="off" spellCheck={false}/><label className="account-key-file">Ou choisir votre fichier de clé<input type="file" accept=".txt,text/plain" disabled={busy} onChange={async e=>{const f=e.target.files?.[0];if(f){if(f.size>4096)setError('Fichier de clé trop volumineux.');else setKeyIn((await f.text()).trim());}e.target.value='';}}/></label><button className="primary" disabled={busy||!keyIn.trim()}>{busy?'Un instant…':'Récupérer mon compte'}</button></form></section>
 </>}
 {(error||account.error)&&<p role="alert" className="notice error">{error||account.error} {account.error&&<button onClick={()=>void account.refresh()}>Réessayer</button>}</p>}{notice&&<p className="notice" role="status">{notice}</p>}
 {account.connected&&gift.code&&<div className="account-actions"><a className="primary" href={giftPath(gift.code,'/cadeau',gift.card)}>Revenir à la carte cadeau</a></div>}
 <footer><a href="/confidentialite">Confidentialité</a> · <a href="/">Retour aux salons</a></footer>
 {editing&&<ProfileEditor accountRevision={account.connected?account.revision:undefined} initial={account.profile} onCancel={()=>setEditing(false)} inRoom={false} onSave={async(p,revision)=>{await account.save(p,revision);setEditing(false);}}/>}
 </main>;
}
