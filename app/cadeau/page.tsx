'use client';
import {useEffect,useState} from 'react';
import {Gift} from 'lucide-react';
import AnimatedLogo from '../components/AnimatedLogo';
import GiftCodeEntry from '../components/GiftCodeEntry';
import type {Wallet} from '../../lib/cosmetics';
import {giftCodeFromHash,giftPath} from '../../lib/gift-links';

export default function GiftPage() {
 const [code,setCode]=useState<string|null>(null);
 const [wallet,setWallet]=useState<Wallet|null>(null);
 const [error,setError]=useState('');
 const [attempt,setAttempt]=useState(0);

 useEffect(()=>{
  const readLink=()=>setCode(giftCodeFromHash(window.location.hash));
  readLink();
  window.addEventListener('hashchange',readLink);
  return()=>window.removeEventListener('hashchange',readLink);
 },[]);

 useEffect(()=>{
  const request=new AbortController();
  setError('');
  void fetch('/api/economy',{cache:'no-store',signal:request.signal}).then(async response=>{
   if(!response.ok)throw Error('Portefeuille indisponible.');
   const data=await response.json() as Wallet;
   if(!request.signal.aborted)setWallet(data);
  }).catch(()=>{
   if(!request.signal.aborted)setError('Impossible de charger votre compte.');
  });
  return()=>request.abort();
 },[attempt]);

 function receiveGift(next:Wallet) {
  setWallet(next);
  window.history.replaceState(window.history.state,'','/cadeau');
 }

 return <main className="account-page">
  <header><a href="/" aria-label="Kikalmo, retour au jeu"><AnimatedLogo/></a><a href="/" className="text-button">Retour au jeu</a></header>
  <section className="account-card">
   <Gift aria-hidden="true"/>
   <h1>Votre carte cadeau Kikalmo</h1>
   <p>{code?'Voulez-vous utiliser ce code cadeau sur votre compte ?':'Saisissez le code de votre carte cadeau pour recevoir vos récompenses.'}</p>
   {error&&<p className="notice error" role="alert">{error} <button type="button" onClick={()=>setAttempt(a=>a+1)}>Réessayer</button></p>}
   {!wallet&&!error&&<p role="status">Chargement du compte…</p>}
   {code!==null&&<GiftCodeEntry key={code} initialCode={code} signInHref={code?giftPath(code,'/compte'):'/compte'} wallet={wallet} onWallet={receiveGift}/>}
   <a href="/">Retour au jeu</a>
  </section>
 </main>;
}
