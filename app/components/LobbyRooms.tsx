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
  <small>{room.name}</small>
  {isChristmasRoom(room.id)&&<small>Éphémère · jusqu’au 6 janvier</small>}
  {!!size&&<small className="quiz-bank-size">{size.toLocaleString('fr-FR')} questions{room.id==='quiz-music'?' · 5 extraits par partie':room.id==='quiz-cinema'?' · Affiches de cinéma':''}</small>}
 </span>;
}

function RoomAction({waiting,label}:{waiting:boolean;label:string}){
 return <span className="room-tile-action" aria-live={waiting?'polite':undefined}>
  {waiting?'Connexion…':label}
  {waiting?<LoaderCircle className="room-loading-icon" size={15} aria-hidden="true"/>:<ArrowRight size={15} aria-hidden="true"/>}
 </span>;
}

export default function LobbyRooms({rooms,friends,loaded,disabled,joiningRoom,onJoin,modeControl,themes=THEMES}:{themes?:typeof THEMES;rooms:Room[];friends:Friend[];loaded:boolean;disabled:boolean;joiningRoom?:string;onJoin:(id:string)=>void;modeControl:ReactNode}){
 const [category,setCategory]=useState('all');
 const ordered=themes.map(theme=>rooms.find(room=>room.id===theme.id)||theme) as Room[];
 const groups=quizRoomGroups(ordered);
 const selected=groups.find(group=>group.id===category)??groups[0];
 const visible=selected?.rooms??ordered;
 const occupied=visible.filter(t=>(t.count||0)>0),available=visible.filter(t=>!t.count);

 return <section aria-labelledby="room-directory-title">
  <div className="room-group-heading room-directory-heading">
   <h2 id="room-directory-title" aria-live="polite">Choisir un salon <span>{visible.length}</span></h2>
   {modeControl}
  </div>
  {groups.length>1&&<div className="quiz-categories" role="group" aria-label="Catégories de QUIZKALMO">
   {groups.map(group=><button type="button" key={group.id} aria-pressed={selected===group} onClick={()=>setCategory(group.id)}>
    {group.label} <span>{group.rooms.length}</span>
   </button>)}
  </div>}
  <div className="lobby-room-groups">
  {(occupied.length>0||!loaded)&&<section className="room-group active-room-group" aria-labelledby="active-rooms-title">
   <div className="room-group-heading"><h3 id="active-rooms-title">En cours <span>{occupied.length}</span></h3><small>Rejoignez les joueurs</small></div>
   <div className="active-room-grid">
    {occupied.map(t=>{
     const count=t.count||0;
     const here=friends.filter(f=>f.room===t.id&&!f.hidden);
     const preview=roomPreview(t.players||[],here,Math.min(5,count)) as {id:string;name:string;avatar?:AvatarData;friend:boolean}[];
     return <button key={t.id} className={'lobby-room occupied'+(here.length?' has-friends':'')} data-seasonal={isChristmasRoom(t.id)||undefined} data-room-theme={roomTheme(t.id)} data-room-mode={t.id.startsWith('quiz-')?'quiz':'kikalmo'} data-joining={joiningRoom===t.id||undefined} style={{'--accent':t.color} as CSSProperties} disabled={disabled||count>=30} onClick={()=>onJoin(t.id)}>
      <RoomArt id={t.id}/>
      <RoomName room={t}/>
      <span className="lobby-room-count">● {count}/30</span>
      <span className="lobby-player-preview">{preview.map(p=><span key={p.id} className={p.friend?'is-friend':''} title={p.name+(p.friend?' · ami':'')}><Avatar value={p.avatar} animated={false} label={p.name+(p.friend?' · ami':'')}/>{p.friend&&<i aria-hidden="true">♥</i>}</span>)}{count>preview.length&&<b className="lobby-more-players">+{count-preview.length}</b>}</span>
      <span className="lobby-room-friends">{here.length?here.length===1?here[0].name+' est ici':here.length+' amis sont ici':'La partie vous attend'}</span>
      <RoomAction waiting={joiningRoom===t.id} label={count>=30?'Salon complet':'Rejoindre'}/>
     </button>;
    })}
    {!occupied.length&&<p className="active-rooms-empty" role="status">{loaded?'Les salons sont libres. Lancez une partie, même en solo.':'Recherche des parties en cours…'}</p>}
   </div>
  </section>}
  <div className="room-group available-room-group">
   {occupied.length>0&&available.length>0&&<div className="room-group-heading"><h3>Salons libres <span>{available.length}</span></h3></div>}
   <div className="available-room-grid">
    {available.map(t=><button key={t.id} className="lobby-room available" data-seasonal={isChristmasRoom(t.id)||undefined} data-room-theme={roomTheme(t.id)} data-room-mode={t.id.startsWith('quiz-')?'quiz':'kikalmo'} data-joining={joiningRoom===t.id||undefined} style={{'--accent':t.color} as CSSProperties} disabled={disabled||!loaded} onClick={()=>onJoin(t.id)}>
     <RoomArt id={t.id}/>
     <RoomName room={t}/>
     <RoomAction waiting={joiningRoom===t.id} label={t.resumable?'Reprendre':'Entrer'}/>
    </button>)}
   </div>
  </div>
  </div>
 </section>;
}
