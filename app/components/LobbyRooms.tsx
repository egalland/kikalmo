'use client';
import type {CSSProperties,ReactNode} from 'react';
import {Play,LoaderCircle,Volume2} from 'lucide-react';
import type {Friend} from '../../lib/friends';
import {roomBadgeMeter,type BadgeProgress} from '../../lib/player-badges';
import type {Avatar as AvatarData} from '../../lib/profile';
import {THEMES,isChristmasRoom,roomPath} from '../../lib/themes';
import {roomPreview} from '../../lib/lobby.mjs';
import Avatar from './Avatar';
import QuizWoolArt from './QuizWoolArt';

type Room=(typeof THEMES)[number]&{count?:number;resumable?:boolean;players?:{id:string;name:string;avatar?:AvatarData}[]};

const roomTheme=(id:string)=>id.replace(/^quiz-/,'');
const illustratedThemes=new Set([
 'general','noel','cinema','people','world','animals','videogames','series','food',
 'music','characters','expressions','objects','myths',
]);

function RoomLink({room,blocked,onJoin,children,className,joining}:{
 room:Room;blocked:boolean;onJoin:(id:string)=>void;children:ReactNode;className:string;joining:boolean;
}){
 const {id,color}=room;
 const href=roomPath(id);
 const props={
  className,style:{'--accent':color} as CSSProperties,
  'data-seasonal':isChristmasRoom(id)||undefined,'data-room-theme':roomTheme(id),
  'data-room-mode':id.startsWith('quiz-')?'quiz':'kikalmo','data-joining':joining||undefined,
 };
 if(!href)return <button type="button" {...props} disabled={blocked} onClick={()=>onJoin(id)}>{children}</button>;
 return <a {...props} href={href} aria-disabled={blocked||undefined} onClick={event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
  event.preventDefault();
  if(!blocked)onJoin(id);
 }}>{children}</a>;
}

function RoomArt({id,first}:{id:string;first:boolean}){
 const theme=roomTheme(id);
 if(id==='quiz-noel')return <span className="quiz-tile-emblem"><img src={`/branding/noel/${id}.webp`} alt="" width={192} height={192} loading="lazy" decoding="async"/></span>;
 if(id.startsWith('quiz-')){
  return <span className="quiz-tile-emblem"><QuizWoolArt id={id} eager={first}/></span>;
 }
 if(!illustratedThemes.has(theme))return null;
 return <img className="room-tile-art" src={`/branding/rooms/${theme}.webp`} alt="" width={theme==='noel'?720:380} height={theme==='noel'?480:252} loading={first?'eager':'lazy'} decoding="async"/>;
}

function RoomName({room}:{room:Room}){
 return <span className="room-tile-name">
  <strong>{room.label}</strong>
  {isChristmasRoom(room.id)&&<small className="room-season-details">Jusqu’au 6 janvier</small>}
  {room.id==='quiz-music'&&<small className="room-audio"><Volume2 size={14} aria-hidden="true"/> Audio</small>}
 </span>;
}

function RoomAction({waiting,label}:{waiting:boolean;label?:string}){
 return <span className="room-tile-action" aria-live={waiting?'polite':undefined}>
  {waiting?<><LoaderCircle className="room-loading-icon" size={15} aria-hidden="true"/>Connexion…</>
   :label??<Play size={14} fill="currentColor" aria-hidden="true"/>}
 </span>;
}

function RoomMeter({progress}:{progress?:BadgeProgress}){
 const meter=progress&&roomBadgeMeter(progress);
 if(!meter)return null;
 const {title,level,value,target,maxed}=meter;
 return <span className="room-tile-meter">
  <span className="sr-only">Écusson {title}, palier {level}{maxed?' atteint':''}, {value} sur {target} XP</span>
  <span className="room-tile-xp" aria-hidden="true">XP</span>
  <span className="room-tile-track" aria-hidden="true"><span style={{width:100*value/target+'%'}}/></span>
  <span className="room-tile-goal" aria-hidden="true">{level}{maxed?' ✓':''} · {value}/{target}</span>
 </span>;
}

export default function LobbyRooms({rooms,friends,loaded,disabled,joiningRoom,onJoin,themes=THEMES,badgeProgress}:{themes?:typeof THEMES;rooms:Room[];friends:Friend[];loaded:boolean;disabled:boolean;joiningRoom?:string;onJoin:(id:string)=>void;badgeProgress?:readonly BadgeProgress[]}){
 const ordered=themes.map(theme=>rooms.find(room=>room.id===theme.id)||theme) as Room[];
 const occupied=ordered.filter(t=>(t.count||0)>0),available=ordered.filter(t=>!t.count);
 const byRoom=new Map<string,BadgeProgress>(badgeProgress?.map(progress=>[progress.id,progress]));

 return <div className="lobby-room-groups">
  {occupied.length>0&&<section className="room-group active-room-group" aria-labelledby="active-rooms-title">
   <div className="room-group-heading"><h2 id="active-rooms-title">En cours</h2></div>
   <div className="active-room-grid">
    {occupied.map((t,i)=>{
     const count=t.count||0;
     const here=friends.filter(f=>f.room===t.id&&!f.hidden);
     const preview=roomPreview(t.players||[],here,Math.min(5,count)) as {id:string;name:string;avatar?:AvatarData;friend:boolean}[];
     return <RoomLink key={t.id} room={t} className={'lobby-room occupied'+(here.length?' has-friends':'')} joining={joiningRoom===t.id} blocked={disabled||count>=30} onJoin={onJoin}>
      <RoomArt id={t.id} first={i===0}/>
      <RoomName room={t}/>
      <span className="lobby-room-count">{count} joueur{count>1?'s':''}</span>
      <span className="lobby-player-preview" data-nosnippet="">{preview.map(p=><span key={p.id} className={p.friend?'is-friend':''} title={p.name+(p.friend?' · ami':'')}><Avatar value={p.avatar} animated={false} label={p.name+(p.friend?' · ami':'')}/>{p.friend&&<i aria-hidden="true">♥</i>}</span>)}{count>preview.length&&<b className="lobby-more-players">+{count-preview.length}</b>}</span>
      {here.length>0&&<span className="lobby-room-friends" data-nosnippet="">{here.length===1?here[0].name+' est ici':here.length+' amis ici'}</span>}
      <RoomAction waiting={joiningRoom===t.id} label={count>=30?'Salon complet':'Rejoindre'}/>
      <RoomMeter progress={byRoom.get(t.id)}/>
     </RoomLink>;
    })}
   </div>
  </section>}
  {available.length>0&&<div className="room-group available-room-group">
   {occupied.length>0&&<div className="room-group-heading"><h2>Salons libres</h2></div>}
   <div className="available-room-grid">
    {available.map((t,i)=><RoomLink key={t.id} room={t} className="lobby-room available" joining={joiningRoom===t.id} blocked={disabled||!loaded} onJoin={onJoin}>
     <RoomArt id={t.id} first={!occupied.length&&i===0}/>
     <RoomName room={t}/>
     <RoomAction waiting={joiningRoom===t.id} label={t.resumable?'Reprendre':undefined}/>
     <RoomMeter progress={byRoom.get(t.id)}/>
    </RoomLink>)}
   </div>
  </div>}
 </div>;
}
