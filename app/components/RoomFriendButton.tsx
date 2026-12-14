'use client';
import {useId,useState} from 'react';
import {Ban,Check,Clock3,MessageCircle,MoreHorizontal,UserCheck,UserPlus} from 'lucide-react';
import type {FriendsController} from '../hooks/useFriends';
import ReportControl from './ReportControl';

type Subject={id:string;name:string};
type Props={player:Subject;room:string;controller:FriendsController};

export function FriendAction({player,room,controller}:Props){
 const {data,busy,ready,action}=controller;
 const [pending,setPending]=useState(false);
 const matches=(person:{slug?:string;playerKey?:string})=>room?person.playerKey===player.id:person.slug===player.id;
 if(!ready||data.blocked.some(matches))return null;
 const friend=data.friends.some(matches),incoming=data.incoming.find(matches),outgoing=data.outgoing.some(matches);
 const textClass=room?'sr-only':undefined;
 if(friend||outgoing)return <span className="room-request-sent" role="status" title={friend?'Amis':'Demande envoyée'}>
  {friend?<UserCheck size={17} aria-hidden="true"/>:<Clock3 size={17} aria-hidden="true"/>}
  <span className={textClass}>{friend?'Amis':'Demande envoyée'}{room&&!friend?' à '+player.name:''}</span>
 </span>;
 async function request(){
  if(pending||busy)return;
  setPending(true);
  try{
   if(incoming){await action('accept',{code:incoming.code});return;}
   if(!data.me&&!await action('register'))return;
   await action(room?'request-room':'request-profile',{...(room?{room}:{}),target:player.id});
  }finally{setPending(false);}
 }
 return <button type="button" className="friend-invite" disabled={pending||busy} onClick={request}
  aria-label={incoming?'Accepter la demande de '+player.name:'Ajouter '+player.name+' en ami'}
  title={incoming?'Accepter la demande':'Ajouter en ami'}>
  {incoming?<Check size={17} aria-hidden="true"/>:<UserPlus size={17} aria-hidden="true"/>}
  <span className={textClass}>{incoming?'Accepter':'Ajouter en ami'}</span>
 </button>;
}

export default function RoomFriendButton({player,room,controller,onChat}:Props&{onChat?:(code:string)=>void}){
 const [expanded,setExpanded]=useState(false);
 const {data,action,busy}=controller,id=useId();
 const friend=data.friends.find(f=>f.playerKey===player.id),blocked=data.blocked.find(f=>f.playerKey===player.id);
 async function block(){
  if(busy)return;
  if(!data.me&&!await action('register'))return;
  const result=blocked?await action('unblock',{code:blocked.code}):await action('block-room',{room,target:player.id});
  if(result)setExpanded(false);
 }
 if(player.id==='me')return null;
 return <>
  <div className="room-friend-action">
   <FriendAction player={player} room={room} controller={controller}/>
   <button type="button" aria-controls={id} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}
    aria-label={'Options pour '+player.name} title="Signaler ou bloquer"><MoreHorizontal size={18}/></button>
  </div>
  <div id={id} className="room-player-tools" hidden={!expanded}>
   {friend&&onChat&&<button type="button" onClick={()=>{setExpanded(false);onChat(friend.code);}}><MessageCircle size={16}/>Message privé</button>}
   <ReportControl room={room} player={player}/>
   {controller.ready&&<button type="button" disabled={busy} onClick={block} aria-label={(blocked?'Débloquer ':'Bloquer ')+player.name}><Ban size={16}/>{blocked?'Débloquer':'Bloquer'}</button>}
  </div>
 </>;
}
