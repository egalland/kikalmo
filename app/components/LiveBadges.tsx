'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {Medal,Trophy} from 'lucide-react';
import {THEMES} from '../../lib/themes';
import {answerBadgeId,isMixedRoom,roomBadgeMeter,TIERS,type BadgeProgress} from '../../lib/player-badges';

type Award={id:string;title:string;tier:number;levels:number;currency:string;amount:number};
type Progress={round:number;badges:BadgeProgress[]};
type Batch={awards:Award[];view:string|null;progress?:Progress};
type Props={room:string;game:string;round:number;theme?:string;solved:boolean;podium:boolean;showProgress:boolean;
 answered:boolean;initialProgress?:readonly BadgeProgress[]};

const shortLabels:Record<string,string>={
 general:'Général','general-qcm':'Gén. QCM','general-rebus':'Gén. Rébus',
 world:'Voyage',series:'Séries',food:'Cuisine',characters:'Persos',people:'Célébrités',
 expressions:'Expressions',objects:'Objets',myths:'Mythes',science:'Sciences',
};

function AnswerBadge({id,progress,solved}:{id:string;progress?:BadgeProgress;solved:boolean}){
 const meter=progress&&roomBadgeMeter(progress,solved);
 const theme=THEMES.find(t=>t.id===id);
 if(!meter||!theme)return <div className="answer-badge" aria-hidden="true"/>;
 const {value,target,title,level,reached,maxed}=meter;
 const gain=solved&&value>0&&(!maxed||reached);
 const short=shortLabels[id.replace(/^quiz-/,'')];
 return <div className="answer-badge" title={title+' · '+level} data-gain={gain||undefined}>
  <span className="answer-badge-theme" title={theme.label}>
   <Medal size={16} aria-hidden="true"/>
   <span className={short?'answer-badge-long':undefined}>{theme.label}</span>
   {short&&<span className="answer-badge-short">{short}</span>}
  </span>
  <span className="answer-badge-track" role="progressbar" aria-label={title+' · '+level}
   aria-valuenow={value} aria-valuemin={0} aria-valuemax={target} aria-valuetext={value+' XP sur '+target}>
   <span className="answer-badge-fill" style={{width:100*value/target+'%','--previous':value?(value-1)/value:0} as CSSProperties}/>
  </span>
  <span className="answer-badge-xp">{gain&&<strong>+1 XP</strong>}</span>
  <span className="answer-badge-count">{value} / {target}</span>
  <span className="answer-badge-tier">{reached?level+' atteint':maxed?level:'Vers '+level}</span>
 </div>;
}

export function AnswerBars({room,theme,badges,solved}:{room:string;theme?:string;badges?:readonly BadgeProgress[];solved:boolean}){
 const secondary=answerBadgeId(room,theme);
 return <div className="answer-badges" role="group" aria-label="Progression des écussons" aria-live="polite">
  <AnswerBadge id={room} progress={badges?.find(b=>b.id===room)} solved={solved}/>
  {isMixedRoom(room)&&<AnswerBadge key={secondary} id={secondary}
   progress={secondary!==room?badges?.find(b=>b.id===secondary):undefined} solved={solved}/>}
 </div>;
}

function send(data:unknown){
 return fetch('/api/notifications',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(8000)});
}

export default function LiveBadges({room,game,round,theme,solved,podium,showProgress,answered,initialProgress}:Props){
 const [snapshot,setSnapshot]=useState<(Progress&{room:string;game:string;earned:boolean})|null>(null);
 const cached=snapshot?.room===room&&snapshot.game===game?snapshot:null;
 // The baseline is read-only. Only fall back to a check on a miss if that read failed.
 const progress=cached?.badges??initialProgress;
 const trigger=podium?'podium':solved?'solved':showProgress&&answered&&!progress?'progress':'';
 const earned=solved&&cached?.round===round&&cached.earned;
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
  void send({action:'room-badges',room,game,round:showProgress?round:undefined}).then(async res=>{
   if(!res.ok)return;
   const batch=await res.json() as Batch;
   if(request===sequence.current&&batch.progress?.round===round){
    setSnapshot({...batch.progress,room,game,earned:trigger==='solved'});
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
  {showProgress&&<AnswerBars key={game+':'+round} room={room} theme={theme} badges={progress} solved={earned}/>}
  {current&&createPortal(<aside role="status" aria-live="polite" style={{position:'fixed',zIndex:1100,top:'max(8px,env(safe-area-inset-top))',left:'50%',transform:'translateX(-50%)',pointerEvents:'none',width:'max-content',maxWidth:'94vw',padding:'8px 16px',border:'2px dashed #e6bf78',borderRadius:18,background:'#253e38',color:'#fff8e6',boxShadow:'0 4px 14px #20160a38',textAlign:'center',fontSize:14,lineHeight:1.35}}>
  <strong style={{color:'#ffd88b'}}><Trophy size={15} aria-hidden="true"/> {current.awards.length>1?'Succès débloqués':'Succès débloqué'}</strong>
  {current.awards.map(a=><div key={a.id}>{a.title}{a.levels>1?' · '+TIERS[a.tier-1]:''} · +{a.amount} {a.currency==='daily'?'étoiles':'pièces'}</div>)}
 </aside>,document.body)}
 </>;
}
