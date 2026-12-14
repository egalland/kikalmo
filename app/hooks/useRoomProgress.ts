'use client';
import {useEffect,useRef,useState} from 'react';
import type {BadgeProgress} from '../../lib/player-badges';

// One read for the lobby or on entering a game. LiveBadges takes over on solves.
export default function useRoomProgress(scope:string|undefined,room:string,game:string){
 const lastGame=useRef<{scope:string;room:string;game:string}|null>(null);
 const [snapshot,setSnapshot]=useState<{scope:string;badges:BadgeProgress[]}>();
 useEffect(()=>{
  if(!scope||(room&&!game))return;
  const controller=new AbortController();
  const query=new URLSearchParams({vue:'salons'});
  // A game can still be resumed after returning to the lobby, before its podium is archived.
  if(room)lastGame.current={scope,room,game};
  const match=lastGame.current;
  if(match?.scope===scope){query.set('room',match.room);query.set('game',match.game);}
  void fetch('/api/profil?'+query,{cache:'no-store',signal:controller.signal}).then(async res=>{
   if(!res.ok)return;
   const {badges}=await res.json() as {badges:BadgeProgress[]};
   if(!controller.signal.aborted&&Array.isArray(badges))setSnapshot({scope,badges});
  }).catch(()=>{/* Keep the last known counters. The next answer also refreshes them. */});
  return ()=>controller.abort();
 },[scope,room,game]);
 return snapshot&&snapshot.scope===scope?snapshot.badges:undefined;
}
