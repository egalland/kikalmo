// Stable ties preserve the theme order, without mutating the server snapshot.
export function sortRooms(rooms) {
  return rooms.map((room,index)=>({room,index})).sort((a,b)=>(b.room.count||0)-(a.room.count||0)||a.index-b.index).map(({room})=>room);
}

// Only public appearance data reaches the lobby; friends take the five visible seats first.
export function roomPreview(players,friends,limit=5){
 const friendKeys=new Set(friends.filter(f=>!f.hidden).map(f=>f.playerKey));
 const previews=players.map(p=>({...p,friend:friendKeys.has(p.id)}));
 for(const f of friends)if(!f.hidden&&!previews.some(p=>p.id===f.playerKey))previews.push({id:f.playerKey||f.code,name:f.name,avatar:f.avatar,friend:true});
 return previews.sort((a,b)=>Number(b.friend)-Number(a.friend)).slice(0,limit);
}

// Prefer an occupied room with space; otherwise start the general room.
export function quickRoom(rooms){
 const open=sortRooms(rooms.filter(r=>(r.count||0)<30));
 return open.find(r=>(r.count||0)>0)?.id||open.find(r=>r.id==='general')?.id||open[0]?.id||null;
}
