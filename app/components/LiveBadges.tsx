'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Medal,Trophy} from 'lucide-react';
import {THEMES} from '../../lib/themes';
import {answerBadgeId,BADGES,TIERS,type BadgeProgress} from '../../lib/player-badges';

type Award={id:string;title:string;tier:number;levels:number;currency:string;amount:number};
type Progress={round:number;badges:BadgeProgress[]};
type Batch={awards:Award[];view:string|null;progress?:Progress};
type Props={room:string;game:string;round:number;theme?:string;solved:boolean;podium:boolean;showProgress:boolean};

export function AnswerBadge({progress,solved}:{progress:BadgeProgress;solved:boolean}){
 const {id,value,tier}=progress;
 const badge=BADGES.find(b=>b.id===id);
 const theme=THEMES.find(t=>t.id===id);
 if(!badge||!theme)return null;
 const maxed=tier===badge.levels.length;
 const reached=solved&&tier>0&&value===badge.levels[tier-1];
 const step=maxed||reached?tier-1:tier;
 const target=badge.levels[step];
 const level=TIERS[step];
 return <div className="answer-badge" role="status" aria-atomic="true" title={badge.title}>
  <span className="answer-badge-theme"><Medal size={17} aria-hidden="true"/>{theme.label}</span>
  {solved&&(!maxed||reached)&&<strong className="answer-badge-gain">+1</strong>}
  <progress value={Math.min(value,target)} max={target} aria-label={badge.title+' · '+level}/>
  {(!maxed||reached)&&<span className="answer-badge-count">{value} / {target}</span>}
  <span className="answer-badge-tier">{reached?level+' atteint':maxed?level:'Vers '+level}</span>
 </div>;
}

function send(data:unknown){
 return fetch('/api/notifications',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
}

export default function LiveBadges({room,game,round,theme,solved,podium,showProgress}:Props){
 const [snapshot,setSnapshot]=useState<(Progress&{room:string;game:string})|null>(null);
 const cached=snapshot?.room===room&&snapshot.game===game?snapshot:null;
 // One snapshot serves all misses until a solve refreshes the counts.
 const trigger=podium?'podium':solved?'solved':showProgress&&!cached?'progress':'';
 const badgeId=answerBadgeId(room,theme);
 const progress=showProgress&&cached&&(!solved||cached.round===round)
  ?cached.badges.find(b=>b.id===badgeId):undefined;
 const sequence=useRef(0);
 const last=useRef('');
 const [queue,setQueue]=useState<Batch[]>([]);
 const current=queue[0];
 useEffect(()=>{
  if(!room||!game||!trigger)return;
  const key=JSON.stringify([room,game,round,trigger]);
  if(last.current===key)return;
  last.current=key;
  const request=++sequence.current;
  if(solved)setSnapshot(null);
  void send({action:'room-badges',room,game,round:showProgress?round:undefined}).then(async res=>{
   if(!res.ok)return;
   const batch=await res.json() as Batch;
   if(request===sequence.current&&batch.progress?.round===round){
    setSnapshot({...batch.progress,room,game});
   }
   if(batch.awards.length)setQueue(q=>[...q,batch]);
  }).catch(()=>{/* The regular inbox still reconciles missed rewards. */});
 },[room,game,round,trigger,showProgress,solved]);
 useEffect(()=>{
  if(!current)return;
  window.dispatchEvent(new Event('wallet-change'));
  let timer:number|undefined;
  function show(){
   window.clearTimeout(timer);
   if(document.hidden)return;
   timer=window.setTimeout(()=>setQueue(q=>q.slice(1)),4500);
  }
  show();
  document.addEventListener('visibilitychange',show);
  return ()=>{window.clearTimeout(timer);document.removeEventListener('visibilitychange',show);};
 },[current]);
 useEffect(()=>{
  if(!current)return;
  const {awards,view}=current;
  function acknowledge(){
   if(document.hidden)return;
   document.removeEventListener('visibilitychange',acknowledge);
   void send({action:'read',ids:awards.map(a=>a.id),view}).then(()=>{
    window.dispatchEvent(new Event('kikalmo-notifications-changed'));
   }).catch(()=>{});
  }
  document.addEventListener('visibilitychange',acknowledge);
  acknowledge();
  return ()=>document.removeEventListener('visibilitychange',acknowledge);
 },[current]);
 return <>
  {progress&&<AnswerBadge progress={progress} solved={solved}/>}
  {current&&createPortal(<aside role="status" aria-live="polite" style={{position:'fixed',zIndex:1100,top:'max(8px,env(safe-area-inset-top))',left:'50%',transform:'translateX(-50%)',pointerEvents:'none',width:'max-content',maxWidth:'94vw',padding:'8px 16px',border:'2px dashed #e6bf78',borderRadius:18,background:'#253e38',color:'#fff8e6',boxShadow:'0 4px 14px #20160a38',textAlign:'center',fontSize:14,lineHeight:1.35}}>
  <strong style={{color:'#ffd88b'}}><Trophy size={15} aria-hidden="true"/> {current.awards.length>1?'Succès débloqués':'Succès débloqué'}</strong>
  {current.awards.map(a=><div key={a.id}>{a.title}{a.levels>1?' · '+TIERS[a.tier-1]:''} · +{a.amount} {a.currency==='daily'?'étoiles':'pièces'}</div>)}
 </aside>,document.body)}
 </>;
}
