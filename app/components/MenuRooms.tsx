import {sortRooms} from '../../lib/lobby.mjs';
import type {Friend} from '../../lib/friends';
import type {THEMES} from '../../lib/themes';
import RoomFriends from './RoomFriends';

type Room=typeof THEMES[number]&{count?:number};

export default function MenuRooms({rooms,friends,currentRoom,busy,onJoin}:{
 rooms:Room[];
 friends:Friend[];
 currentRoom:string;
 busy:boolean;
 onJoin:(id:string)=>void;
}){
 const sorted:Room[]=sortRooms(rooms);
 const busiest=sorted.find(room=>(room.count??0)>0);
 return <div className="menu-rooms">
  {sorted.map(room=>{
   const count=room.count??0;
   const current=room.id===currentRoom;
   const full=count>=30;
   return <button type="button" key={room.id} className="menu-room"
    aria-current={current||undefined} disabled={current||busy||full} onClick={()=>onJoin(room.id)}>
    <span className="menu-room-symbol" aria-hidden="true">{room.icon}</span>
    <span>
     <strong>{room.label}</strong>
     <small>{current?'Salon actuel':full?'Complet':(room===busiest?'Le plus animé · ':'')+count+' joueur'+(count>1?'s':'')}</small>
     <RoomFriends friends={friends.filter(friend=>!friend.hidden&&friend.room===room.id)}/>
    </span>
   </button>;
  })}
 </div>;
}
