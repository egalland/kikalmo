export const REPORT_LABELS:Record<string,string>={error:'Erreur',category:'Mauvaise catégorie',variant:'Autre réponse possible',difficulty:'Trop obscur',hint:'Indice peu utile',harassment:'Harcèlement',abuse:'Propos inappropriés',spam:'Spam',name:'Pseudo inapproprié',cheating:'Triche',other:'Autre'};
export const PLAYER_REPORT_REASONS=['name','harassment','abuse','cheating','spam','other'];
export type ReportMessage={id:string;player:string;name:string;text:string;kind:string;round?:number;at?:number;private?:boolean};
export type ReportQuestion={answer:string;hint?:string;theme?:string;masked?:string};
export type ReportActor={name:string;key:string;source:'snapshot'|'profile'|'unknown'};
export type ReportSnapshot={version:2;capturedAt:number;reporter:ReportActor;game:{id:string;round:number;phase:string;endedAt?:number};subject?:ReportMessage;question?:ReportQuestion;messages:ReportMessage[]};
export type PlayerReportSnapshot=Omit<ReportSnapshot,'game'|'subject'|'question'> & {target:{name:string};game?:ReportSnapshot['game']};
export type StoredReport={id:string;kind:string;room:string;item_key:string;reason:string;detail:string;context:string;created_at:number;status:string;reporter_key?:string;reporter_name?:string|null;target_player?:string|null};
export type AdminReport={id:string;kind:string;room:string;reason:string;detail:string;created_at:number;status:string;reporter:ReportActor;target?:ReportActor;subject:ReportMessage|null;question:ReportQuestion|null;messages:ReportMessage[];capture:'snapshot'|'partial'|'missing';game:ReportSnapshot['game']|null;moderation?:{available:boolean;actions:import('./moderation-shared').ModerationAction[]}};
const str=(v:unknown,max=200)=>typeof v==='string'?v.slice(0,max):'';
const key=(v:unknown)=>str(v,8);
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const time=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:undefined;
function parsed(value:string){try{return obj(JSON.parse(value));}catch{return {};}}
export function reportMessage(value:unknown,reporterKey=''):ReportMessage{
 const m=obj(value);
 return {id:str(m.id,100),player:m.player==='me'?key(reporterKey):key(m.player),name:str(m.name,40)||'Joueur',text:str(m.text,500),kind:str(m.kind,20)||'chat',...(time(m.at)!==undefined?{at:time(m.at)}:{}),...(time(m.round)!==undefined?{round:time(m.round)}:{}),private:!!m.private};
}
/** Old reports retain their original text. Recovered names are labelled as current profiles. */
export function adminReports(rows:StoredReport[]):AdminReport[]{
 const contexts=rows.map(row=>parsed(row.context));
 const subjects=rows.map((row,i)=>{
  const c=contexts[i];if(row.kind!=='message')return null;
  return c.version===2?reportMessage(c.subject):reportMessage({...c,id:row.item_key,kind:'chat'});
 });
 return rows.map((row,i)=>{
  const c=contexts[i],actor=obj(c.reporter),snapshot=c.version===2,subject=subjects[i];
  const actorName=snapshot?str(actor.name,40):str(row.reporter_name,40);
  const reporter:ReportActor={name:actorName||'Pseudo non conservé',key:snapshot?key(actor.key):key(row.reporter_key),source:actorName&&actor.source!=='unknown'?(snapshot&&actor.source!=='profile'?'snapshot':'profile'):'unknown'};
  const person=obj(c.target);
  const target:ReportActor|undefined=row.kind==='player'&&snapshot
   ?{name:str(person.name,40)||'Joueur',key:key(row.target_player),source:'snapshot'}:undefined;
  const q=obj(snapshot?c.question:c),question=row.kind==='question'?{answer:str(q.answer,500)||'Question non conservée',hint:str(q.hint,1200)||undefined,theme:str(q.theme,80)||undefined,masked:str(q.masked,500)||undefined}:null;
  let messages:ReportMessage[]=[];
  if(snapshot&&Array.isArray(c.messages))messages=c.messages.slice(0,16).map(m=>reportMessage(m,reporter.key));
  else if(subject?.at){
   // Recover only text actually retained in another report, never invented history.
   const retained=new Map<string,ReportMessage>();
   subjects.forEach((m,j)=>{if(m?.at&&rows[j].room===row.room&&Math.abs(m.at-subject.at!)<=120000)retained.set(m.id,m);});
   const ordered=[...retained.values()].sort((a,b)=>(a.at??0)-(b.at??0)),index=ordered.findIndex(m=>m.id===subject.id);
   messages=ordered.slice(Math.max(0,index-8),index+5);
  }
  if(!messages.length&&subject)messages=[subject];
  const g=obj(c.game),game=snapshot&&c.game?{id:str(g.id,100),round:time(g.round)||0,phase:str(g.phase,30),endedAt:time(g.endedAt)}:null;
  return {id:row.id,kind:row.kind,room:row.room,reason:row.reason,detail:row.detail,created_at:row.created_at,status:row.status,reporter,target,subject,question,messages,capture:snapshot?'snapshot':messages.length>1?'partial':'missing',game};
 });
}
