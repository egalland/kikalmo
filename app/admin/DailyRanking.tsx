'use client';
import {useEffect,useState} from 'react';
import type {readDailyRanking} from '../../lib/stats';
import {DAILY_SCORE_FROM} from '../../lib/daily-ranking';

type Ranking=Awaited<ReturnType<typeof readDailyRanking>>;
export default function DailyRanking({day,generatedAt}:{day:string;generatedAt:number}){
 const [page,setPage]=useState(1),[ranking,setRanking]=useState<Ranking|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  setRanking(null);setError('');
  async function load(){
   try{
    const response=await fetch(`/api/admin/daily-ranking?day=${day}&page=${page}`,{signal:controller.signal});
    if(!response.ok){
     const problem=await response.json() as {error?:string};
     throw Error(problem.error||'Chargement impossible.');
    }
    const data=await response.json() as Ranking;
    if(!controller.signal.aborted)setRanking(data);
   }catch(e){if(!controller.signal.aborted)setError((e as Error).message);}
  }
  void load();return ()=>controller.abort();
 },[day,page,retry,generatedAt]);
 if(error)return <p role="alert">{error} <button className="stats-btn quiet" onClick={()=>setRetry(n=>n+1)}>Réessayer</button></p>;
 if(!ranking)return <p role="status">Chargement du classement…</p>;
 if(!ranking.total)return <p>Aucune réussite enregistrée ce jour-là.</p>;
 return <>
  <ol className="stats-ranking" start={(ranking.page-1)*10+1}>{ranking.rows.map((row,i)=><li key={i}><span><strong>{row.name}</strong><small>{new Date(row.solvedAt!).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris'})}</small></span><b>{row.tries} essai{row.tries>1?'s':''}</b></li>)}</ol>
  <div className="stats-pager"><button className="stats-btn quiet" disabled={ranking.page<=1} onClick={()=>setPage(ranking.page-1)}>Précédent</button><span>Page {ranking.page} / {ranking.pages}</span><button className="stats-btn quiet" disabled={ranking.page>=ranking.pages} onClick={()=>setPage(ranking.page+1)}>Suivant</button></div>
  <p className="stats-note">{day>=DAILY_SCORE_FROM?'Le score additionne le temps en secondes et 60 secondes par erreur. À égalité, le nombre d’essais puis l’heure de résolution départagent les joueurs.':'Les joueurs sont classés par nombre d’essais puis par heure de résolution.'}</p>
 </>;
}
