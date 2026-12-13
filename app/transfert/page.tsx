'use client';
import {useEffect,useRef,useState} from 'react';
import {CURRENT_ORIGIN,LEGACY_ORIGIN} from '../../lib/profile-transfer';
import {preserveGuestProfile,useAccount} from '../components/AccountProvider';
import AnimatedLogo from '../components/AnimatedLogo';
import Avatar from '../components/Avatar';

type Step =
 | {kind:'loading';message:string}
 | {kind:'confirm';challenge:string}
 | {kind:'connected'}
 | {kind:'missing'}
 | {kind:'error';message:string};

const validToken=(token?:string):token is string=>!!token&&/^[a-f0-9]{64}$/.test(token);
const restart=CURRENT_ORIGIN+'/transfert';
const destination=CURRENT_ORIGIN+'/compte';
const failed='La vérification n’a pas abouti. Relancez le transfert sur Kikalmo.fr.';

async function transfer(body:Record<string,string>){
 const response=await fetch('/api/profile-transfer',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
  cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)
 }).catch(()=>null);
 if(!response)throw Error(failed);
 const data=await response.json().catch(()=>null) as {challenge?:string;code?:string;ok?:boolean;error?:string}|null;
 if(!response.ok||!data)throw Error(data?.error||failed);
 return data;
}

export default function TransferPage(){
 const account=useAccount();
 const [{origin,hash}]=useState(()=>typeof location==='undefined'?{origin:'',hash:''}:{origin:location.origin,hash:location.hash});
 const [progress,setProgress]=useState<Step|null>(null);
 const started=useRef(false),submitting=useRef(false);
 const {ready,error,connected,profile,scope,guestTransferScope}=account;

 function initialStep():Step{
  if(!ready)return {kind:'loading',message:'Vérification de votre profil…'};
  if(error)return {kind:'error',message:'Impossible de vérifier le compte sur cet appareil. Réessayez dans quelques instants.'};
  if(origin===LEGACY_ORIGIN){
   const challenge=hash.match(/^#demande=([a-f0-9]{64})$/)?.[1];
   if(!challenge)return {kind:'error',message:'Commencez le transfert depuis Kikalmo.fr.'};
   if(!profile||!(connected?scope:guestTransferScope))return {kind:'missing'};
   return {kind:'confirm',challenge};
  }
  if(origin!==CURRENT_ORIGIN)return {kind:'error',message:'Le transfert est disponible sur Kikalmo.fr.'};
  if(connected)return {kind:'connected'};
  return {kind:'loading',message:hash?'Ouverture de votre profil sur Kikalmo.fr…':'Recherche de votre profil sur l’ancienne adresse…'};
 }
 const step=progress??initialStep();

 function showError(reason:unknown){
  setProgress({kind:'error',message:reason instanceof Error?reason.message:failed});
 }

 useEffect(()=>{
  // Le fragment est éphémère. Le retirer avant d’attendre la session, y compris en StrictMode.
  if(location.hash)history.replaceState(history.state,'',location.pathname);
  if(!ready||error||connected||origin!==CURRENT_ORIGIN||started.current)return;
  started.current=true;
  async function recover(){
   if(!hash){
    const {challenge}=await transfer({action:'start'});
    if(!validToken(challenge))throw Error(failed);
    location.replace(LEGACY_ORIGIN+'/transfert#demande='+challenge);
    return;
   }
   const code=hash.match(/^#retour=([a-f0-9]{64})$/)?.[1];
   if(!code)throw Error('Ce lien de transfert est incomplet. Relancez le transfert sur Kikalmo.fr.');
   preserveGuestProfile();
   const {ok}=await transfer({action:'redeem',code});
   if(ok!==true)throw Error(failed);
   location.replace('/compte?transfert=ok');
  }
  void recover().catch(showError);
 },[ready,error,connected,origin,hash]);

 async function authorize(){
  if(step.kind!=='confirm'||!profile||submitting.current)return;
  submitting.current=true;
  setProgress({kind:'loading',message:'Transfert de votre profil vers Kikalmo.fr…'});
  try{
   let accountScope=scope;
   if(!connected){
    if(!guestTransferScope)throw Error(failed);
    const created=await account.act('create',{profile,guestTransferScope,transferChallenge:step.challenge});
    accountScope=created.scope;
   }
   if(!accountScope)throw Error(failed);
   const {code}=await transfer({action:'authorize',challenge:step.challenge,scope:accountScope});
   if(!validToken(code))throw Error(failed);
   location.replace(restart+'#retour='+code);
  }catch(reason){showError(reason);}
 }

 return <main className="account-page transfer-page">
  <header><a href={CURRENT_ORIGIN} aria-label="Retour à Kikalmo.fr"><AnimatedLogo/></a><a href={destination} className="text-button">Mon compte</a></header>
  <h1>Retrouver mon profil</h1>
  {step.kind==='loading'&&<section className="account-card" role="status"><p>{step.message}</p></section>}
  {step.kind==='confirm'&&profile&&<section className="account-character transfer-confirm">
   <Avatar value={profile.avatar} label={profile.name}/>
   <div>
    <h2>{profile.name}</h2>
    <p>{connected?'Retrouvez ce personnage, ses achats et sa progression sur Kikalmo.fr.':'Votre personnage invité et sa progression seront liés à un compte Kikalmo. Vous pourrez ensuite sauvegarder votre clé depuis Mon compte.'}</p>
    <p>Votre partie invitée sur Kikalmo.fr restera séparée. Déconnectez-vous pour la retrouver.</p>
    <div className="account-actions">
     <button type="button" className="primary" onClick={()=>void authorize()}>{connected?'Continuer avec '+profile.name:'Lier et transférer mon profil'}</button>
     <a href={destination}>Annuler</a>
    </div>
   </div>
  </section>}
  {step.kind==='connected'&&<section className="account-card">
   <h2>Un compte est déjà connecté</h2>
   <p>Vous jouez déjà sur Kikalmo.fr{profile&&<> avec <strong>{profile.name}</strong></>}. Pour retrouver un autre profil, déconnectez d’abord ce compte.</p>
   <div className="account-actions"><a className="primary" href="/compte">Ouvrir mon compte</a><a href={CURRENT_ORIGIN}>Retour au jeu</a></div>
  </section>}
  {(step.kind==='missing'||step.kind==='error')&&<section className="account-card">
   {step.kind==='missing'?<>
    <h2>Aucun ancien profil reconnu</h2>
    <p>Ouvrez Kikalmo.fr avec l’appareil et le navigateur que vous utilisiez pour jouer sur l’ancienne adresse. Si vous avez sauvegardé votre clé, vous pouvez aussi l’utiliser sur Kikalmo.fr.</p>
   </>:<p role="alert">{step.message}</p>}
   <div className="account-actions">
    {step.kind==='error'&&<a className="primary" href={restart}>Recommencer</a>}
    <a href={destination+'#cle'}>Utiliser ma clé</a>
    <a href={destination}>Retour à mon compte</a>
   </div>
  </section>}
 </main>;
}
