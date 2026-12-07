'use client';
import {useEffect,useState} from 'react';
import {Gift} from 'lucide-react';
import AnimatedLogo from '../components/AnimatedLogo';
import GiftCodeEntry from '../components/GiftCodeEntry';
import {COSMETICS,type Wallet} from '../../lib/cosmetics';
import type {GiftContents} from '../../lib/gifts';
import {giftCodeFromHash,giftPath} from '../../lib/gift-links';

type Preview={card?:GiftContents;accountConnected?:boolean;error?:string;signIn?:boolean};

export default function GiftPage({cardId}:{cardId?:string}) {
 const [code,setCode]=useState<string|null>(null);
 const [loaded,setLoaded]=useState<{code:string;data:Preview}|null>(null);
 const [attempt,setAttempt]=useState(0);

 useEffect(()=>{
  const readLink=()=>setCode(giftCodeFromHash(window.location.hash));
  readLink();
  window.addEventListener('hashchange',readLink);
  return()=>window.removeEventListener('hashchange',readLink);
 },[]);

 useEffect(()=>{
  if(code===null)return;
  const request=new AbortController();
  setLoaded(null);
  const options=code?{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({code,card:cardId,preview:true}),
  }:{};
  void fetch(code?'/api/gifts':'/api/economy',{...options,cache:'no-store',signal:request.signal}).then(async response=>{
   const data=await response.json() as Preview;
   if(!request.signal.aborted)setLoaded({code,data:{...data,signIn:response.status===401}});
  }).catch(()=>{
   if(!request.signal.aborted)setLoaded({code,data:{error:'Impossible de charger votre carte cadeau.'}});
  });
  return()=>request.abort();
 },[code,cardId,attempt]);

 function receiveGift(_wallet:Wallet) {
  window.history.replaceState(window.history.state,'','/cadeau');
 }

 const current=loaded&&loaded.code===code?loaded.data:null;
 const gift=current?.card;
 const signIn=code?giftPath(code,'/compte',cardId):'/compte';
 return <main className="account-page">
  <header><a href="/" aria-label="Kikalmo, retour au jeu"><AnimatedLogo/></a><a href="/" className="text-button">Retour au jeu</a></header>
  <section className="account-card">
   <Gift aria-hidden="true"/>
   <h1>{gift?.label||'Votre carte cadeau Kikalmo'}</h1>
   {!current&&<p role="status">Chargement de la carte…</p>}
   {current?.error&&<p className="notice error" role="alert">{current.error} {!current.signIn&&<button type="button" onClick={()=>setAttempt(a=>a+1)}>Réessayer</button>}</p>}
   {current?.signIn&&<p><a href={signIn}>Connecter mon compte</a></p>}
   {gift&&<><h2>Contenu de la carte</h2><ul>
    {gift.room>0&&<li>{gift.room.toLocaleString('fr-FR')} pièces de laine</li>}
    {gift.daily>0&&<li>{gift.daily.toLocaleString('fr-FR')} étoiles de laine</li>}
    {gift.skins.map(id=><li key={id}>{COSMETICS.find(item=>item.id===id)?.name??'Cosmétique'}</li>)}
   </ul></>}
   {current&&!current.error&&(!code||gift)&&<GiftCodeEntry key={code} initialCode={code??''} signInHref={signIn} wallet={current} onWallet={receiveGift} confirmOnly={!!code}/>}
  </section>
 </main>;
}
