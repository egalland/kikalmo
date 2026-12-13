'use client';
import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {GUEST_OUTFITS_PREFIX,guestOutfits} from '../../lib/favorite-outfits';
import {syncGuestAppearance} from '../../lib/maille-guest';
import {PROFILE_KEY,parseProfile,DEFAULT_AVATAR,randomName,type Profile} from '../../lib/profile';
import {CURRENT_ORIGIN,LEGACY_ORIGIN,legacyReturnPath} from '../../lib/profile-transfer';
type State={scope?:string;guestTransferScope?:string;connected:boolean;profile:Profile|null;revision:number;devices:number;hasKey:boolean};
const initial:State={connected:false,profile:null,revision:0,devices:0,hasKey:false};
type Controller=State&{ready:boolean;error:string;transferLink:{href:string;label:string}|null;refresh:()=>Promise<void>;save:(profile:Profile,revision?:number)=>Promise<Profile>;act:(action:string,extra?:Record<string,unknown>)=>Promise<{key?:string;scope?:string}>};
const stateOnly=(s:State):State=>({scope:s.scope,connected:s.connected,profile:s.profile,revision:s.revision,devices:s.devices,hasKey:s.hasKey});
const Context=createContext<Controller|null>(null);
export const useAccount=()=>{const c=useContext(Context);if(!c)throw Error('Compte indisponible');return c;};
function cached(){try{return parseProfile(localStorage.getItem(PROFILE_KEY));}catch{return null;}}
export function preserveGuestProfile(){
 try{localStorage.setItem('kikalmo-guest-profile',JSON.stringify(cached()));}catch{}
}
function store(profile:Profile|null){try{if(profile)localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));else localStorage.removeItem(PROFILE_KEY);}catch{}}
function defaultProfile():Profile{
 return {version:1,name:randomName(),avatar:{...DEFAULT_AVATAR}};
}
function guestProfile(fallback:Profile|null){
 const existing=cached();
 if(existing)return existing;
 const profile=fallback||defaultProfile();
 store(profile);
 return profile;
}
const onTransferPage=()=>location.pathname==='/transfert'||location.pathname==='/transfert/';
export default function AccountProvider({children}:{children:ReactNode}){
 const [state,setState]=useState<State>(initial),[ready,setReady]=useState(false),[error,setError]=useState('');const current=useRef(state),serial=useRef(0);useLayoutEffect(()=>{current.current=state;},[state]);
 const previousGuest=useRef<Profile|null|undefined>(undefined);
 const refresh=useCallback(async()=>{
  const mine=++serial.current,source=onTransferPage()&&location.origin===LEGACY_ORIGIN;
  // Sur l’ancienne adresse, une visite de contrôle ne doit jamais créer de personnage à importer.
  if(source&&previousGuest.current===undefined)previousGuest.current=cached();
  try{
   const r=await fetch(source?'/api/account?transfer=1':'/api/account',{cache:'no-store',signal:AbortSignal.timeout(12000)});
   const d=await r.json() as State&{error?:string};
   if(!r.ok)throw Error(d.error);
   if(mine!==serial.current)return;
   const ended=current.current.connected&&!d.connected;
   if(ended)store(null);
   const guestTransferScope=source&&!d.connected&&previousGuest.current?d.guestTransferScope:undefined;
   let profile=d.profile;
   if(!d.connected){
    if(source)profile=guestTransferScope?previousGuest.current??null:null;
    else profile=guestProfile(ended?null:current.current.profile);
   }
   setState({...stateOnly(d),profile,guestTransferScope});
   if(d.connected)store(profile);else if(profile&&!source)syncGuestAppearance(profile);
   setError(ended?'Votre session a pris fin. Ouvrez Mon compte pour la récupérer.':'');
  }catch(e){
   if(mine!==serial.current)return;
   setError(e instanceof Error?e.message:'Compte indisponible.');
   if(!source)setState(s=>({...s,profile:s.profile||cached()||defaultProfile()}));
  }finally{if(mine===serial.current)setReady(true);}
 },[]);
 useEffect(()=>{
  const returned=legacyReturnPath(new URL(location.href));
  if(returned)history.replaceState(history.state,'',returned);
  void refresh();
  const cancelPending=()=>{serial.current++;};
  // Le serveur revalide l’identité affichée à la confirmation. Ne pas la remplacer en cours de transfert.
  if(onTransferPage())return cancelPending;
  const visible=()=>{if(!document.hidden)void refresh();};
  const timer=setInterval(visible,30000);
  document.addEventListener('visibilitychange',visible);
  return()=>{cancelPending();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[refresh]);
 async function act(action:string,extra:Record<string,unknown>={}){
  serial.current++;
  if(action==='import'&&!current.current.connected)preserveGuestProfile();
  let transferKey='', transferred='';
  if(action==='create'&&!current.current.connected){
   let hasLocal=false;
   try{hasLocal=Object.keys(localStorage).some(key=>key.startsWith(GUEST_OUTFITS_PREFIX));}catch{}
   if(hasLocal){
    const scope=await fetch('/api/outfits',{cache:'no-store',headers:{'X-Kikalmo-View':'guest'}});
    const source=await scope.json() as {guestScope?:string;error?:string};
    if(!scope.ok||!source.guestScope)throw Error(source.error||'Impossible de vérifier les tenues invitées.');
    transferKey=GUEST_OUTFITS_PREFIX+source.guestScope;
    transferred=localStorage.getItem(transferKey)||'';
    if(transferred)extra={...extra,outfits:guestOutfits(localStorage,transferKey),guestOutfitScope:source.guestScope};
   }
  }
  const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...extra})}),d=await r.json() as State&{error?:string;key?:string;restoredGuest?:boolean;guestOutfitsImported?:boolean};
  serial.current++;
  if(!r.ok){if(r.status===409&&d.connected){setState(stateOnly(d));store(d.profile);}throw Error(d.error||'Opération impossible.');}
  if(action==='create'&&transferred&&d.connected&&d.guestOutfitsImported){
   try{if(localStorage.getItem(transferKey)===transferred)localStorage.removeItem(transferKey);}catch{}
  }
  if(action==='logout'){let guest:Profile|null=null;if(d.restoredGuest){try{guest=parseProfile(localStorage.getItem('kikalmo-guest-profile'));}catch{}}guest=guest||defaultProfile();store(guest);setState({...initial,profile:guest});}
  else if(typeof d.connected==='boolean'){setState(stateOnly(d));store(d.profile);}
  setError('');return d;
 }
 async function save(profile:Profile,revision?:number){
  if(revision!==undefined&&!current.current.connected)throw Error('Votre session a pris fin. Reconnectez le compte avant d’enregistrer ce personnage.');
  if(current.current.connected){const d=await act('profile',{profile,revision:revision??current.current.revision}) as unknown as State;return d.profile!;}
  if(error)throw Error('Impossible de vérifier le compte. Réessayez avant de modifier votre personnage.');
  store(profile);setState(s=>({...s,profile}));syncGuestAppearance(profile,true);return profile;
 }
 const origin=ready?location.origin:'';
 const transferLink=origin===LEGACY_ORIGIN?{href:CURRENT_ORIGIN+'/transfert',label:'Passer sur Kikalmo.fr'}
  :origin===CURRENT_ORIGIN&&!state.connected?{href:'/transfert',label:'Retrouver mon ancien profil'}:null;
 return <Context.Provider value={{...state,ready,error,transferLink,refresh,save,act}}>{children}</Context.Provider>;
}
