'use client';
import {X} from 'lucide-react';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {GUEST_OUTFITS_PREFIX,guestOutfits} from '../../lib/favorite-outfits';
type PrivacySettings={choice:string|null|undefined;busy:boolean;choose:(statistics:boolean)=>Promise<void>;showSettings:()=>void};
const PrivacyContext=createContext<PrivacySettings|null>(null);
export function usePrivacySettings(){return useContext(PrivacyContext);}
export function PrivacyCard(){
 const settings=useContext(PrivacyContext);
 if(!settings||settings.choice!==null)return null;
 return <section className="privacy-card" aria-labelledby="privacy-card-title"><div className="privacy-card-copy"><span className="eyebrow muted">VOTRE CHOIX</span><h2 id="privacy-card-title">Un petit coup de pouce pour Kikalmo ?</h2><p>Avec votre accord, nous mesurons les visites et votre activité de jeu pour améliorer Kikalmo. Vous pouvez continuer sans statistiques : le jeu reste identique.</p><a href="/confidentialite">Comprendre l’utilisation de mes données</a></div><div className="privacy-card-choices"><button type="button" disabled={settings.busy} onClick={()=>settings.choose(true)}>Accepter les statistiques</button><button type="button" disabled={settings.busy} onClick={()=>settings.choose(false)}>Continuer sans statistiques</button><button type="button" className="privacy-card-details" onClick={settings.showSettings}>Voir mes préférences</button></div></section>;
}
export default function PrivacyControls({children}:{children?:ReactNode}={}){
 const [choice,setChoice]=useState<string|null|undefined>(undefined),[open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[erase,setErase]=useState(false);const dialog=useRef<HTMLDialogElement>(null),sent=useRef(false),choiceSaved=useRef(false);
 useEffect(()=>{let active=true;fetch('/api/privacy',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const d=await r.json() as {choice:string|null};if(active&&!choiceSaved.current)setChoice(d.choice==='yes'||d.choice==='no'?d.choice:null);}).catch(()=>{if(active)setError('Impossible de charger les réglages. Les statistiques facultatives restent désactivées.');});return()=>{active=false;};},[]);
 useEffect(()=>{if(choice==='yes'&&!sent.current){sent.current=true;void fetch('/api/visits',{method:'POST',keepalive:true}).catch(()=>{});}},[choice]);
 useEffect(()=>{const element=dialog.current;if(open&&element&&!element.open)element.showModal();},[open]);
 async function choose(statistics:boolean){setBusy(true);setError('');try{const r=await fetch('/api/privacy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({statistics})});if(!r.ok)throw Error('Ton choix n’a pas pu être enregistré. Réessaie.');choiceSaved.current=true;setChoice(statistics?'yes':'no');setOpen(false);if(!statistics)sent.current=false;}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function download(){
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/privacy?export=1',{cache:'no-store'});
   if(!response.ok)throw Error('Le téléchargement a échoué. Réessaie.');
   const data=await response.json() as {guestOutfitScope?:string;favoriteOutfits?:unknown[]};
   if(data.guestOutfitScope){
    try{data.favoriteOutfits=guestOutfits(localStorage,GUEST_OUTFITS_PREFIX+data.guestOutfitScope);}catch(e){
     if(e instanceof DOMException&&e.name==='SecurityError')data.favoriteOutfits=[];
     else throw e;
    }
    delete data.guestOutfitScope;
   }
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='Kikalmo_mes_donnees.json';document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(e){setError(e instanceof Error?e.message:'Le téléchargement a échoué. Réessaie.');}
  finally{setBusy(false);}
 }
 async function remove(){setBusy(true);setError('');try{const r=await fetch('/api/privacy',{method:'DELETE'});if(!r.ok)throw Error('L’effacement n’a pas pu être terminé. Réessaie.');const data=await r.json() as {guestOutfitScope?:string};try{if(data.guestOutfitScope)localStorage.removeItem(GUEST_OUTFITS_PREFIX+data.guestOutfitScope);for(const k of ['sv-profile-v1','sv-name','kikalmo-keyboard'])localStorage.removeItem(k);}catch{}location.assign('/?donnees=effacees');}catch(e){setError((e as Error).message);setBusy(false);}}
 return <PrivacyContext.Provider value={{choice,busy,choose,showSettings:()=>{setErase(false);setOpen(true);}}}>{children}<button className="privacy-launch" onClick={()=>{setErase(false);setOpen(true);}}>Confidentialité et cookies</button>
 {open&&<dialog ref={dialog} className="privacy-dialog" onCancel={()=>setOpen(false)} onClose={()=>{if(dialog.current&&!dialog.current.open)setOpen(false);}}><button type="button" className="ui-close" onClick={()=>setOpen(false)} aria-label="Fermer"><X size={20} aria-hidden="true"/></button><h2>Tes données, tes choix.</h2><p>Les cookies nécessaires gardent ta partie et tes réglages. Les statistiques de visite et d’activité sont facultatives.</p><p>Statistiques : <strong>{choice==='yes'?'acceptées':choice==='no'?'refusées':'pas encore choisies'}</strong>. Le retrait de l’accord efface les identifiants et événements statistiques de l’identité courante. Sur un compte connecté, cet historique est commun aux appareils ; les autres appareils conservent leur propre choix de consentement. Les compteurs déjà agrégés restent conservés.</p><div className="privacy-actions"><button disabled={busy} onClick={()=>choose(false)}>Refuser / retirer mon accord</button><button disabled={busy} onClick={()=>choose(true)}>Accepter les statistiques</button></div><hr/><h3>Mes données de jeu</h3><p>En compte connecté, ces actions concernent tout le compte et ses appareils. En mode invité, elles concernent ce navigateur. L’effacement retire aussi le classement du jour et fait quitter les salons.</p><button type="button" disabled={busy} onClick={()=>void download()}>Télécharger mes données (JSON)</button>{!erase?<button className="privacy-delete" onClick={()=>setErase(true)}>Effacer mes données…</button>:<div><p>Confirmer l’effacement du profil, de la progression, des amis, des participations et des messages du compte connecté (ou du navigateur invité) ?</p><div className="privacy-actions"><button disabled={busy} onClick={()=>setErase(false)}>Annuler</button><button disabled={busy} onClick={remove}>Confirmer l’effacement</button></div></div>}<p><a href="/confidentialite">Politique de confidentialité</a> · <a href="/mentions-legales">Mentions et crédits</a></p>{error&&<p role="alert">{error}</p>}</dialog>}{error&&!open&&<p className="privacy-error" role="alert">{error} <button onClick={()=>setOpen(true)}>Ouvrir les réglages</button></p>}</PrivacyContext.Provider>;
}
