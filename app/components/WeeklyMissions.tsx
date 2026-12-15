'use client';
import {useEffect,useState} from 'react';
import {dailyRollover} from '../../lib/daily-ranking';
import {CurrencyAmount} from './Currency';
import type {weeklyMissions} from '../../lib/economy';

type Week=ReturnType<typeof weeklyMissions>;
type Quest=Week['quests'][number];

export default function WeeklyMissions({room,solved}:{room?:string;solved?:boolean}){
 const [week,setWeek]=useState<Week>(),[wins,setWins]=useState<Quest[]>([]);
 useEffect(()=>{
  let controller:AbortController|undefined;
  const refresh=()=>{
   controller?.abort();
   controller=new AbortController();
   const signal=controller.signal;
   fetch('/api/missions',{cache:'no-store',signal}).then(r=>r.ok?r.json() as Promise<Week>:null)
    .then(data=>{if(data?.quests&&!signal.aborted)setWeek(data);}).catch(()=>{});
  };
  const progress=(event:Event)=>{
   controller?.abort();
   const data=(event as CustomEvent<Week&{credits:string[]}>).detail;
   setWeek(data);
   const earned=data.quests.filter(q=>data.credits?.includes(q.id));
   if(earned.length)setWins(earned);
  };
  refresh();
  window.addEventListener('focus',refresh);
  window.addEventListener('kikalmo-missions',progress);
  let timer:number;
  function schedule(){
   const now=Date.now();
   timer=window.setTimeout(()=>{refresh();schedule();},dailyRollover(now)-now+250);
  }
  schedule();
  return ()=>{controller?.abort();clearTimeout(timer);window.removeEventListener('focus',refresh);window.removeEventListener('kikalmo-missions',progress);};
 },[]);
 useEffect(()=>{if(wins.length){const timer=setTimeout(()=>setWins([]),5000);return ()=>clearTimeout(timer);}},[wins]);
 if(!week)return null;
 const rows=week.quests.filter(q=>!room||((q.id==='focus'?q.rooms.some(r=>r===room):room.startsWith('quiz-')===(q.id==='quiz'))&&(q.value<q.goal||wins.some(w=>w.id===q.id))))
  .map(q=><div className="mission-row" key={q.id}>
    <span>{q.value===q.goal?'✓ ':''}{room&&q.id==='focus'?'Salons':q.title}</span>
    <span className="mission-thread" role="progressbar" aria-label={q.title} aria-valuenow={q.value} aria-valuemin={0} aria-valuemax={q.goal}><i style={{width:q.value/q.goal*100+'%',transformOrigin:'left','--start':q.value?(q.value-1)/q.value:0} as React.CSSProperties}/></span>
    <b>{q.value}/{q.goal}</b>
    {!room&&<CurrencyAmount currency={q.currency} amount={q.amount}/>}
   </div>);
 if(room)return <>
  {solved&&!!rows.length&&<div className="mission-live" aria-label="Missions de la semaine"><strong>Quêtes</strong>{rows}</div>}
  {!!wins.length&&<div className="mission-win" role="status">Mission{wins.length>1?'s':''} terminée{wins.length>1?'s':''}
   {wins.map(q=><div key={q.id}>{q.title} · +{q.amount} {q.currency==='daily'?'étoiles':'pièces'}</div>)}</div>}
 </>;
 return <details className="missions" id="missions" open={typeof window!=='undefined'&&window.location.hash==='#missions'||undefined}>
  <summary>Missions de la semaine <b>{week.quests.filter(q=>q.value===q.goal).length}/{week.quests.length}</b></summary>
  <small>Bonnes réponses · Renouvellement le lundi</small>
  {rows}
 </details>;
}
