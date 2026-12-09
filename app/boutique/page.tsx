'use client';
import {useAccount} from '../components/AccountProvider';
import {useEffect,useState} from 'react';
import CosmeticShop from '../components/CosmeticShop';
import ProfileEditor from '../components/ProfileEditor';
import SiteHeader from '../components/SiteHeader';
import FriendsPanel from '../components/FriendsPanel';
import PrivateMessenger from '../components/PrivateMessenger';
import useFriends from '../hooks/useFriends';
import {roomHref} from '../../lib/lobby.mjs';
import {DEFAULT_AVATAR,PROFILE_KEY,type Profile} from '../../lib/profile';
import type {Wallet} from '../../lib/cosmetics';
export default function Boutique(){
 const account=useAccount();
 const [profile,setProfile]=useState<Profile|null>(null),[wallet,setWallet]=useState<Wallet|null>(null),[editing,setEditing]=useState(false),[error,setError]=useState('');
 const friends=useFriends(profile),[friendsOpen,setFriendsOpen]=useState(false),[privateOpen,setPrivateOpen]=useState(false),[privatePeer,setPrivatePeer]=useState('');
 function openPrivate(code:string){setPrivatePeer(code);setPrivateOpen(true);setFriendsOpen(false);}
 async function loadWallet(){try{const r=await fetch('/api/economy');const d=await r.json() as Wallet&{error?:string};if(!r.ok)throw Error(d.error||'Collection indisponible.');setWallet(d);setError('');}catch(e){setError(e instanceof Error?e.message:'Collection indisponible.');}}
 useEffect(()=>{if(account.ready){setProfile(account.profile);void loadWallet();}},[account.ready,JSON.stringify(account.profile)]);
 useEffect(()=>{const refresh=()=>void loadWallet();window.addEventListener('kikalmo-wallet-updated',refresh);return()=>window.removeEventListener('kikalmo-wallet-updated',refresh);},[]);
 async function save(p:Profile,revision?:number){p=await account.save(p,revision);if(!account.connected)try{localStorage.setItem(PROFILE_KEY,JSON.stringify(p));}catch{throw Error('La sauvegarde est bloquée par ce navigateur.');}setProfile(p);setEditing(false);void loadWallet();}
 return <main className="yarn-boutique">
 <SiteHeader menu={{
  current:'shop',
  character:{label:'Mon personnage',disabled:!account.ready,open:()=>setEditing(true)},
  friends:{pending:friends.data.incoming.length,open:()=>setFriendsOpen(true)},
 }}/>
 {error&&<p className="notice error" role="alert">{error} <button onClick={()=>void loadWallet()}>Réessayer</button></p>}
 <CosmeticShop avatar={profile?.avatar||DEFAULT_AVATAR} wallet={wallet} onWallet={setWallet} onCharacter={()=>setEditing(true)}/>
 <PrivateMessenger controller={friends} profile={profile} open={privateOpen} onOpen={setPrivateOpen} selectedCode={privatePeer} onSelect={setPrivatePeer} onFriends={()=>setFriendsOpen(true)} onProfile={()=>setEditing(true)}/>{friendsOpen&&<FriendsPanel onChat={openPrivate} controller={friends} profile={profile} currentRoom="" onClose={()=>setFriendsOpen(false)} onProfile={()=>setEditing(true)} onJoin={id=>{window.location.assign(roomHref(id));}}/>}{editing&&<ProfileEditor accountRevision={account.connected?account.revision:undefined} initial={profile} onSave={save} onCancel={()=>setEditing(false)} inRoom={false}/>}</main>;
}
