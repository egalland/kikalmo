'use client';

import {useEffect,useRef,useState} from 'react';
import {Bell,Check,ChevronRight,Copy,Download,FileUp,KeyRound,LogOut,Shield,Shirt,UserRound} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import Avatar from '../components/Avatar';
import {ColorModeSettings} from '../components/ColorMode';
import SiteHeader from '../components/SiteHeader';
import {giftCodeFromHash,giftPath} from '../../lib/gift-links';
import {CURRENT_ORIGIN} from '../../lib/profile-transfer';

type AccountAction='create'|'import'|'export'|'rotate'|'logout';

export default function AccountPage(){
 const account=useAccount();
 const [busy,setBusy]=useState<AccountAction|null>(null);
 const [error,setError]=useState(''),[notice,setNotice]=useState('');
 const [legacyKey,setLegacyKey]=useState(''),[keyIn,setKeyIn]=useState('');
 const [exported,setExported]=useState<{scope:string;key:string}|null>(null);
 const [reveal,setReveal]=useState(false),[copied,setCopied]=useState(false),[confirm,setConfirm]=useState(false);
 const [gift,setGift]=useState({code:'',card:''});
 const [transferred,setTransferred]=useState(false);
 const recovery=useRef<HTMLDetailsElement>(null), secret=useRef<HTMLElement>(null), alert=useRef<HTMLDivElement>(null);
 const {connected,profile,transferLink,ready}=account;
 const keyOut=connected&&exported&&exported.scope===account.scope?exported.key:'';

 useEffect(()=>{
  const url=new URL(location.href);
  setGift({code:giftCodeFromHash(url.hash),card:url.searchParams.get('carte')??''});
  if(url.searchParams.get('transfert')==='ok'){
   setTransferred(url.origin===CURRENT_ORIGIN);
   url.searchParams.delete('transfert');
   history.replaceState(history.state,'',url);
  }
 },[]);
 useEffect(()=>{
  if(!ready)return;
  function recover(){
   if(location.hash!=='#cle'||!recovery.current)return;
   recovery.current.open=true;
   recovery.current.scrollIntoView({block:'nearest'});
  }
  recover();
  window.addEventListener('hashchange',recover);
  return()=>window.removeEventListener('hashchange',recover);
 },[ready]);
 useEffect(()=>{
  setConfirm(false);
  setReveal(false);
  setCopied(false);
  setExported(value=>value?.scope===account.scope?value:null);
 },[account.scope]);
 useEffect(()=>{
  if(keyOut)secret.current?.focus({preventScroll:false});
 },[keyOut]);
 useEffect(()=>{
  if(error||notice||account.error)alert.current?.scrollIntoView({block:'nearest'});
 },[error,notice,account.error]);

 async function act(action:AccountAction){
  if(busy)return;
  setBusy(action);setTransferred(false);setError('');setNotice('');
  try{
   const data=await account.act(action,{
    ...(action==='create'?{profile,...(legacyKey.trim()?{key:legacyKey.trim()}:{})}:{}),
    ...(action==='import'?{key:keyIn}:{}),
   });
   setKeyIn('');setLegacyKey('');setConfirm(false);setReveal(false);setCopied(false);
   if(action==='import'||action==='logout'){
    setExported(null);
    if(location.hash==='#cle')history.replaceState(history.state,'',location.pathname+location.search);
    setNotice(action==='logout'?'Cet appareil est déconnecté.':'Compte récupéré.');
   }else if(data.key&&data.scope){
    setExported({key:data.key,scope:data.scope});
    if(action==='rotate')setNotice('Clé renouvelée. Les autres appareils ont été déconnectés.');
    if(action==='create')setNotice('Compte créé. Garde une copie de ta clé.');
   }
  }catch(e){setError(e instanceof Error?e.message:'Opération impossible.');}
  finally{setBusy(null);}
 }

 function download(){
  if(!keyOut)return;
  const url=URL.createObjectURL(new Blob([keyOut+'\n'],{type:'text/plain'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='Kikalmo_cle_compte_privee.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
 }

 async function copy(){
  if(!keyOut)return;
  setError('');
  try{await navigator.clipboard.writeText(keyOut);setCopied(true);}
  catch{setError('Affiche la clé et sélectionne-la pour la copier.');}
 }

 const restore=<form onSubmit={e=>{e.preventDefault();void act('import');}}>
  <p>{connected?'Sauvegarde ta clé actuelle avant de changer de compte. ':'Ton profil invité reste sur cet appareil. '}Les progressions restent séparées.</p>
  <label htmlFor="account-key-in">Clé privée</label>
  <div className="account-key-input">
   <input id="account-key-in" type="password" value={keyIn} onChange={e=>setKeyIn(e.target.value)}
    placeholder="KK1_…" maxLength={80} required autoComplete="off" spellCheck={false} disabled={!!busy}/>
   <label className="account-key-file">
    <FileUp size={18} aria-hidden="true"/>Fichier
    <input type="file" aria-label="Importer un fichier de clé" accept=".txt,text/plain" disabled={!!busy} onChange={async e=>{
     const file=e.target.files?.[0];
     e.target.value='';
     if(!file)return;
     setError('');setKeyIn('');
     try{
      if(file.size>4096){setError('Fichier de clé trop volumineux.');return;}
      const key=(await file.text()).trim();
      if(!key||key.length>80){setError('Fichier de clé invalide.');return;}
      setKeyIn(key);
     }catch{setError('Impossible de lire ce fichier.');}
    }}/>
   </label>
  </div>
  <button className="primary" type="submit" disabled={!!busy||!keyIn.trim()}>{busy==='import'?'Connexion…':'Se connecter'}</button>
 </form>;

 return <div className="account-shell">
  <SiteHeader ownProfile/>
  <main className="account-page">
   <h1>Réglages</h1>
   <ColorModeSettings/>
   {!ready?<p role="status">Chargement…</p>:<>
    <section className="account-identity">
     {profile&&<Avatar value={profile.avatar} animated={false} label={profile.name}/>}
     <div><h2>{profile?.name||'Mon profil'}</h2><p>{connected?'Compte connecté':'Profil invité'}</p></div>
     <nav aria-label="Personnage" className="account-actions">
      <a href="/profil"><UserRound size={17} aria-hidden="true"/>Mon profil</a>
      <a href="/profil?vue=vestiaire"><Shirt size={17} aria-hidden="true"/>Vestiaire</a>
     </nav>
    </section>
    {transferred&&(connected
     ?<p role="status" className="notice">Profil transféré sur Kikalmo.fr.</p>
     :<p role="alert" className="notice error">Connexion non confirmée. Autorise les cookies et réessaie.</p>)}
    <div ref={alert} className="account-feedback">
     {(error||account.error)&&<p role="alert" className="notice error">{error||account.error} {account.error&&<button onClick={()=>void account.refresh()}>Réessayer</button>}</p>}
     {notice&&<p className="notice" role="status">{notice}</p>}
    </div>
    {connected&&gift.code&&<div className="account-actions"><a className="primary" href={giftPath(gift.code,'/cadeau',gift.card)}>Revenir à la carte cadeau</a></div>}
    {transferLink&&transferLink.href!=='/transfert'&&!busy&&<section className="account-card">
     <h2>Passer sur Kikalmo.fr</h2>
     <p>Confirme ton profil pour garder tes achats et ta progression.</p>
     <div className="account-actions"><a className="primary" href={transferLink.href}>Transférer mon profil</a></div>
    </section>}
    {connected?<section className="account-card">
     <h2><KeyRound size={20} aria-hidden="true"/>Ma clé privée</h2>
     {keyOut?<section ref={secret} className="account-secret" tabIndex={-1} aria-label="Sauvegarder la clé">
      <p>Cette clé donne accès à ton compte. Garde une copie en lieu sûr et ne la partage jamais. Aucune récupération par e-mail.</p>
      <input aria-label="Clé du compte" type={reveal?'text':'password'} readOnly value={keyOut} autoComplete="off" spellCheck={false}/>
      <div className="account-actions">
       <button onClick={()=>setReveal(v=>!v)}>{reveal?'Masquer':'Afficher'}</button>
       <button onClick={()=>void copy()}>{copied?<Check size={17} aria-hidden="true"/>:<Copy size={17} aria-hidden="true"/>}{copied?'Copiée':'Copier'}</button>
       <button className="primary" onClick={download}><Download size={17} aria-hidden="true"/>Télécharger</button>
       <button onClick={()=>setExported(null)}>Fermer</button>
      </div>
     </section>:account.hasKey?<>
      <p>Utilise ta clé pour retrouver ta progression sur un autre appareil.</p>
      <button className="primary" disabled={!!busy} onClick={()=>void act('export')}>{busy==='export'?'Chargement…':'Sauvegarder ma clé'}</button>
     </>:<p>Clé indisponible sur cet appareil. Tu peux la renouveler ici.</p>}
     <details key={account.hasKey?'saved':'missing'} open={!account.hasKey} onToggle={e=>{if(!e.currentTarget.open)setConfirm(false);}}>
      <summary>Renouveler ma clé</summary>
      <p>La nouvelle clé remplace l’ancienne et déconnecte les autres appareils. Tes données sont conservées.</p>
      <p>L’administration peut consulter ou remplacer ta clé pour t’aider à récupérer ton compte.</p>
      {!confirm?<button disabled={!!busy} onClick={()=>setConfirm(true)}>Renouveler…</button>:<div className="account-actions">
       <button disabled={!!busy} onClick={()=>void act('rotate')}>Confirmer le renouvellement</button>
       <button disabled={!!busy} onClick={()=>setConfirm(false)}>Annuler</button>
      </div>}
     </details>
     <details>
      <summary>Appareils et déconnexion</summary>
      <p>{account.devices} appareil{account.devices>1?'s':''} connecté{account.devices>1?'s':''}. Sauvegarde ta clé avant de te déconnecter.</p>
      <button disabled={!!busy} onClick={()=>void act('logout')}><LogOut size={17} aria-hidden="true"/>Déconnecter cet appareil</button>
     </details>
    </section>:<section className="account-card">
     <h2>Créer un compte</h2>
     <p>Garde ton personnage, tes achats, tes amis et ta progression. Crée ta clé sur l’appareil où tu joues.</p>
     <details>
      <summary>Ancienne clé de statistiques</summary>
      <p>Si la clé est déjà sur cet appareil, elle sera liée automatiquement.</p>
      <label htmlFor="account-legacy-key">Autre clé à associer</label>
      <input id="account-legacy-key" type="password" value={legacyKey} onChange={e=>setLegacyKey(e.target.value)}
       maxLength={80} autoComplete="off" spellCheck={false} placeholder="KK1_…" disabled={!!busy}/>
     </details>
     {profile?<button className="primary" disabled={!!busy||!!account.error} onClick={()=>void act('create')}>
      {busy==='create'?'Création…':'Créer ma clé'}
     </button>:<div className="account-actions"><a className="primary" href="/profil?vue=vestiaire">Créer mon personnage</a></div>}
    </section>}
    <details key={connected?'switch':'recover'} ref={recovery} id="cle" className="account-card" open={!connected}>
     <summary>{connected?'Changer de compte':'Récupérer mon compte'}</summary>
     {restore}
     {transferLink?.href==='/transfert'&&!busy&&<div className="account-recover">
      <a href={transferLink.href}>{transferLink.label}<ChevronRight size={16} aria-hidden="true"/></a>
      <p>Sans clé, utilise le navigateur où tu jouais sur l’ancienne adresse.</p>
     </div>}
    </details>
   </>}
   <nav className="account-card account-links" aria-label="Préférences">
    <a href="/notifications#reglages"><Bell size={19} aria-hidden="true"/>Notifications<ChevronRight size={17} aria-hidden="true"/></a>
    <a href="/confidentialite"><Shield size={19} aria-hidden="true"/>Confidentialité<ChevronRight size={17} aria-hidden="true"/></a>
   </nav>
  </main>
 </div>;
}
