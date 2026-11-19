'use client';
import type {CSSProperties} from 'react';
import {
 ArrowRight,ArrowUpRight,Atom,Clapperboard,Drama,Gamepad2,Globe2,Grid2X2,KeyRound,
 MessageCircle,Music,PawPrint,Puzzle,Sparkles,Theater,Tv,UtensilsCrossed,WandSparkles,
} from 'lucide-react';
import type {Friend} from '../../lib/friends';
import type {Avatar as AvatarData} from '../../lib/profile';
import {THEMES} from '../../lib/themes';
import {roomPreview} from '../../lib/lobby.mjs';
import quizBank from '../../lib/quiz-bank-info.json';
import Avatar from './Avatar';

const emblems={
 general:Sparkles,cinema:Clapperboard,people:Theater,world:Globe2,animals:PawPrint,
 videogames:Gamepad2,series:Tv,food:UtensilsCrossed,music:Music,characters:Drama,
 expressions:MessageCircle,objects:KeyRound,myths:WandSparkles,science:Atom,
 'general-qcm':Grid2X2,'general-rebus':Puzzle,
};
type Room=(typeof THEMES)[number]&{count?:number;resumable?:boolean;players?:{id:string;name:string;avatar?:AvatarData}[]};

function RoomEmblem({room}:{room:Room}){
 const theme=room.id.replace(/^quiz-/,'') as keyof typeof emblems;
 const Emblem=emblems[theme]||Sparkles;
 return <span className="room-emblem" aria-hidden="true"><Emblem strokeWidth={1.6}/></span>;
}

function RoomName({room}:{room:Room}){
 const size=(quizBank.counts as Record<string,number>)[room.id];
 return <span className="room-tile-name">
  <strong>{room.label}</strong>
  <small>{room.name}</small>
  {!!size&&<small className="quiz-bank-size">{size.toLocaleString('fr-FR')} questions{room.id==='quiz-music'?' · 5 extraits par partie':room.id==='quiz-cinema'?' · Affiches de cinéma':''}</small>}
 </span>;
}

export default function LobbyRooms({rooms,friends,loaded,disabled,onJoin,themes=THEMES}:{themes?:typeof THEMES;rooms:Room[];friends:Friend[];loaded:boolean;disabled:boolean;onJoin:(id:string)=>void}){
 const ordered=themes.map(theme=>rooms.find(room=>room.id===theme.id)||theme) as Room[];
 const occupied=ordered.filter(t=>(t.count||0)>0),available=ordered.filter(t=>!t.count);

 return <div className="lobby-room-groups">
  {(occupied.length>0||!loaded)&&<section className="room-group active-room-group" aria-labelledby="active-rooms-title">
   <div className="room-group-heading"><h2 id="active-rooms-title">En cours <span>{occupied.length}</span></h2><small>Rejoignez les joueurs</small></div>
   <div className="active-room-grid">
    {occupied.map(t=>{
     const count=t.count||0;
     const here=friends.filter(f=>f.room===t.id&&!f.hidden);
     const preview=roomPreview(t.players||[],here,Math.min(5,count)) as {id:string;name:string;avatar?:AvatarData;friend:boolean}[];
     return <button key={t.id} className={'lobby-room occupied'+(here.length?' has-friends':'')} style={{'--accent':t.color} as CSSProperties} disabled={disabled||count>=30} onClick={()=>onJoin(t.id)}>
      <RoomEmblem room={t}/>
      <RoomName room={t}/>
      <span className="lobby-room-count">● {count}/30</span>
      <span className="lobby-player-preview">{preview.map(p=><span key={p.id} className={p.friend?'is-friend':''} title={p.name+(p.friend?' · ami':'')}><Avatar value={p.avatar} animated={false} label={p.name+(p.friend?' · ami':'')}/>{p.friend&&<i aria-hidden="true">♥</i>}</span>)}{count>preview.length&&<b className="lobby-more-players">+{count-preview.length}</b>}</span>
      <span className="lobby-room-friends">{here.length?here.length===1?here[0].name+' est ici':here.length+' amis sont ici':'La partie vous attend'}</span>
      <span className="lobby-room-action">{count>=30?'Salon complet':'Rejoindre la partie'} <ArrowUpRight size={15} aria-hidden="true"/></span>
     </button>;
    })}
    {!occupied.length&&<p className="active-rooms-empty" role="status">{loaded?'Les salons sont libres. Lancez une partie, même en solo.':'Recherche des parties en cours…'}</p>}
   </div>
  </section>}
  <section className="room-group available-room-group" aria-labelledby="available-rooms-title">
   <div className="room-group-heading"><h2 id="available-rooms-title">Choisir un salon <span>{available.length}</span></h2></div>
   <div className="available-room-grid">
    {available.map(t=><button key={t.id} className="lobby-room available" style={{'--accent':t.color} as CSSProperties} disabled={disabled||!loaded} onClick={()=>onJoin(t.id)}>
     <RoomEmblem room={t}/>
     <RoomName room={t}/>
     <span className="available-room-action">{t.resumable?'Reprendre':'Entrer'} <ArrowRight size={15} aria-hidden="true"/></span>
    </button>)}
   </div>
  </section>
 </div>;
}
