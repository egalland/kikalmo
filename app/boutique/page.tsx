'use client';
import {useEffect,useState} from 'react';
import {Shirt,UsersRound} from 'lucide-react';
import {useAccount} from '../components/AccountProvider';
import CosmeticShop from '../components/CosmeticShop';
import ProfileEditor from '../components/ProfileEditor';
import SiteHeader from '../components/SiteHeader';
import FriendsPanel from '../components/FriendsPanel';
import PrivateMessenger from '../components/PrivateMessenger';
import useFriends,{FriendsContext} from '../hooks/useFriends';
import {DEFAULT_AVATAR,PROFILE_KEY,type Profile} from '../../lib/profile';
import type {Wallet} from '../../lib/cosmetics';

export default function Boutique(){
 const account=useAccount(),profile=account.profile;
 const [wallet,setWallet]=useState<Wallet|null>(null),[editing,setEditing]=useState(false),[error,setError]=useState('');
 const [fittingItem,setFittingItem]=useState<number>();
 const friends=useFriends(profile),[friendsOpen,setFriendsOpen]=useState(false),[privateOpen,setPrivateOpen]=useState(false),[privatePeer,setPrivatePeer]=useState('');
 function openPrivate(code:string){setPrivatePeer(code);setPrivateOpen(true);setFriendsOpen(false);}
 function openWardrobe(id?:number){
  setFittingItem(id&&wallet?.owned.includes(id)?id:undefined);
  setEditing(true);
 }
 async function loadWallet(){
  try{
   const r=await fetch('/api/economy');
   const d=await r.json() as Wallet&{error?:string};
   if(!r.ok)throw Error(d.error||'Collection indisponible.');
   setWallet(d);setError('');
  }catch(e){setError(e instanceof Error?e.message:'Collection indisponible.');}
 }
 useEffect(()=>{if(account.ready)void loadWallet();},[account.ready,account.scope]);
 useEffect(()=>{const refresh=()=>void loadWallet();window.addEventListener('kikalmo-wallet-updated',refresh);return()=>window.removeEventListener('kikalmo-wallet-updated',refresh);},[]);
 async function save(p:Profile,revision?:number){
  p=await account.save(p,revision);
  if(!account.connected)try{localStorage.setItem(PROFILE_KEY,JSON.stringify(p));}catch{throw Error('Sauvegarde bloquée par le navigateur.');}
  setEditing(false);
 }
 return <FriendsContext.Provider value={friends}>
  <SiteHeader actions={<button type="button" className="site-action" aria-label="Vestiaire" title="Vestiaire" disabled={!account.ready} onClick={()=>openWardrobe()}><Shirt size={18} aria-hidden="true"/><span>Vestiaire</span></button>}
   menu={<button type="button" onClick={()=>setFriendsOpen(true)}><UsersRound size={18} aria-hidden="true"/>Amis</button>}/>
  <main className="yarn-boutique">
   {error&&<p className="notice error" role="alert">{error} <button type="button" onClick={()=>void loadWallet()}>Réessayer</button></p>}
   <CosmeticShop avatar={profile?.avatar||DEFAULT_AVATAR} wallet={wallet} onWallet={setWallet} onCharacter={openWardrobe}/>
  </main>
  <PrivateMessenger controller={friends} profile={profile} open={privateOpen} onOpen={setPrivateOpen} selectedCode={privatePeer} onSelect={setPrivatePeer} onFriends={()=>setFriendsOpen(true)} onProfile={()=>openWardrobe()}/>
  {friendsOpen&&<FriendsPanel onChat={openPrivate} controller={friends} profile={profile} currentRoom="" onClose={()=>setFriendsOpen(false)} onProfile={()=>openWardrobe()} onJoin={id=>{window.location.assign('/?room='+id);}}/>}
  {editing&&<ProfileEditor accountRevision={account.connected?account.revision:undefined} initial={profile} initialItem={fittingItem} onSave={save} onCancel={()=>setEditing(false)} inRoom={false}/>}
 </FriendsContext.Provider>;
}
