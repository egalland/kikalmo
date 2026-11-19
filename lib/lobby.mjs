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

// Schedule from completion so a slower response cannot overwrite a newer list.
export function watchRoomDirectory(interval, onRooms, onError) {
 let stopped=false, timer, request;
 async function refresh(){
  if(stopped||document.hidden||request)return;
  clearTimeout(timer);
  const controller=new AbortController();
  request=controller;
  const deadline=setTimeout(()=>controller.abort(),10000);
  try{
   const response=await fetch('/api/game',{signal:controller.signal});
   if(!response.ok)throw Error('directory');
   const data=await response.json();
   if(!Array.isArray(data.rooms))throw Error('directory');
   if(!stopped)onRooms(data.rooms);
  }catch{
   if(!stopped)onError();
  }finally{
   clearTimeout(deadline);
   request=undefined;
   if(!stopped&&!document.hidden)timer=setTimeout(refresh,interval);
  }
 }
 const visibility=()=>{if(document.hidden)clearTimeout(timer);else void refresh();};
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('online',refresh);
 void refresh();
 return ()=>{
  stopped=true;clearTimeout(timer);request?.abort();
  document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('online',refresh);
 };
}
