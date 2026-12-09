'use client';
import {useState,type CSSProperties,type ReactNode} from 'react';
import {ArrowRight,LoaderCircle} from 'lucide-react';
import type {Friend} from '../../lib/friends';
import type {Avatar as AvatarData} from '../../lib/profile';
import {THEMES,isChristmasRoom} from '../../lib/themes';
import {quizRoomGroups,roomPreview} from '../../lib/lobby.mjs';
import quizBank from '../../lib/quiz-bank-info.json';
import {QUESTION_COUNTS} from '../../lib/bank-info';
import Avatar from './Avatar';
import QuizWoolArt from './QuizWoolArt';

type Room=(typeof THEMES)[number]&{count?:number;resumable?:boolean;players?:{id:string;name:string;avatar?:AvatarData}[]};

const roomTheme=(id:string)=>id.replace(/^quiz-/,'');
const illustratedThemes=new Set([
 'general','noel','cinema','people','world','animals','videogames','series','food',
 'music','characters','expressions','objects','myths',
]);

function RoomArt({id}:{id:string}){
 const theme=roomTheme(id);
 if(id==='quiz-noel')return <span className="quiz-tile-emblem"><img src={`/branding/noel/${id}.webp`} alt="" width={192} height={192} loading="lazy" decoding="async"/></span>;
 if(id.startsWith('quiz-')){
  return <span className="quiz-tile-emblem"><QuizWoolArt id={id}/></span>;
 }
 if(!illustratedThemes.has(theme))return null;
 return <img className="room-tile-art" src={`/branding/rooms/${theme}.webp`} alt="" loading="lazy" decoding="async"/>;
}

function RoomName({room}:{room:Room}){
 if(room.id==='noel')return <span className="room-tile-name">
  <strong>{room.label}</strong>
  <small>Mots du réveillon</small>
  <small className="room-season-details">{QUESTION_COUNTS.noel} mots · Jusqu’au 6 janv.</small>
 </span>;
 const size=(quizBank.counts as Record<string,number>)[room.id];
 return <span className="room-tile-name">
  <strong>{room.label}</strong>
  <small>{isChristmasRoom(room.id)?'Jusqu’au 6 janvier':room.name}</small>
  {!!size&&<small className="quiz-bank-size">{size.toLocaleString('fr-FR')} questions{room.id==='quiz-music'?' · 5 extraits par partie':room.id==='quiz-cinema'?' · Affiches de cinéma':''}</small>}
 </span>;
}

type DirectoryProps={
 themes?:typeof THEMES;
 rooms:Room[];
 friends:Friend[];
 loaded:boolean;
 disabled:boolean;
 joiningRoom?:string;
 onJoin:(id:string)=>void;
 modeControl:ReactNode;
 presence:string|null;
};

function RoomPlayers({room,friends}:{room:Room;friends:Friend[]}){
 const count=room.count||0;
 const preview=roomPreview(room.players||[],friends,Math.min(5,count)) as {
  id:string;name:string;avatar?:AvatarData;friend:boolean;
 }[];
 return <>
  <span className="lobby-room-count" aria-label={count+' sur 30 joueurs'}>● {count}/30</span>
  <span className="lobby-player-preview">
   {preview.map(p=>{
    const label=p.name+(p.friend?' · ami':'');
    return <span key={p.id} className={p.friend?'is-friend':''} title={label}>
     <Avatar value={p.avatar} animated={false} label={label}/>
     {p.friend&&<i aria-hidden="true">♥</i>}
    </span>;
   })}
   {count>preview.length&&<b className="lobby-more-players">+{count-preview.length}</b>}
  </span>
  {friends.length>0&&<span className="lobby-room-friends">
   {friends.length===1?friends[0].name+' est ici':friends.length+' amis sont ici'}
  </span>}
 </>;
}

export default function LobbyRooms({rooms,friends,loaded,disabled,joiningRoom,onJoin,modeControl,presence,themes=THEMES}:DirectoryProps){
 const [category,setCategory]=useState('all');
 const ordered=themes.map(theme=>rooms.find(room=>room.id===theme.id)||theme) as Room[];
 const groups=quizRoomGroups(ordered);
 const selected=groups.find(group=>group.id===category)??groups[0];
 const visible=selected?.rooms??ordered;
 const occupied=visible.filter(t=>(t.count||0)>0),available=visible.filter(t=>!t.count);

 function roomCard(room:Room){
  const count=room.count||0;
  const waiting=joiningRoom===room.id;
  const here=count?friends.filter(f=>f.room===room.id&&!f.hidden):[];
  const state=count?'occupied':'available';
  const action=waiting?'Connexion…':count>=30?'Salon complet':count?'Rejoindre':room.resumable?'Reprendre':'Entrer';
  return <button type="button" key={room.id} className={'lobby-room '+state+(here.length?' has-friends':'')}
   data-seasonal={isChristmasRoom(room.id)||undefined} data-room-theme={roomTheme(room.id)}
   data-room-mode={room.id.startsWith('quiz-')?'quiz':'kikalmo'} data-joining={waiting||undefined}
   style={{'--accent':room.color} as CSSProperties} disabled={disabled||!loaded||count>=30} onClick={()=>onJoin(room.id)}>
   <RoomArt id={room.id}/>
   <RoomName room={room}/>
   {count>0&&<RoomPlayers room={room} friends={here}/>}
   <span className="room-tile-action" aria-live={waiting?'polite':undefined}>
    <span className={action==='Entrer'?'room-action-label':undefined}>{action}</span>
    {waiting?<LoaderCircle className="room-loading-icon" size={15} aria-hidden="true"/>:<ArrowRight size={15} aria-hidden="true"/>}
   </span>
  </button>;
 }

 return <div id="choose-theme" tabIndex={-1}>
  <div className="room-directory-heading">
   <h1 id="room-directory-title">Les salons <span aria-live="polite">{visible.length}</span></h1>
   {modeControl}
   <p className="lobby-presence" role="status">{presence||(
    groups.length>1?'Quiz en solo ou entre amis.':'Retrouve les voyelles, en solo ou entre amis.'
   )}</p>
  </div>
  {groups.length>1&&<div className="quiz-categories" role="group" aria-label="Catégories du quiz">
   {groups.map(group=><button type="button" key={group.id} aria-pressed={selected===group} onClick={()=>setCategory(group.id)}>
    {group.label} <span>{group.rooms.length}</span>
   </button>)}
  </div>}
  <div className="lobby-room-groups">
  {occupied.length>0&&<section className="room-group active-room-group" aria-labelledby="active-rooms-title">
   <div className="room-group-heading"><h2 id="active-rooms-title">En cours <span>{occupied.length}</span></h2></div>
   <div className="active-room-grid">{occupied.map(roomCard)}</div>
  </section>}
  {available.length>0&&<div className="room-group available-room-group">
   {occupied.length>0&&<div className="room-group-heading"><h2>Salons libres <span>{available.length}</span></h2></div>}
   <div className="available-room-grid">{available.map(roomCard)}</div>
  </div>}
  </div>
 </div>;
}
