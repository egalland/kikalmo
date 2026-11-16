'use client';
import {useEffect,useRef,useState} from 'react';
import AdventFresco from '../components/AdventFresco';
import {GIFT_REVEAL_MS} from '../components/WoolGiftReveal';
import AdventGiftDialog from '../components/AdventGiftDialog';
import Avatar from '../components/Avatar';
import {CurrencyAmount} from '../components/Currency';
import {DEFAULT_AVATAR,previewItem} from '../../lib/profile';
import '../avent/advent.css';
type Reward={day:number;room:number;daily:number;skin?:number;skinName?:string};
type Demo={year:number;demoOnly:boolean;rewards:Reward[];phrases:{day:number;answer:string;category:string;hint:string}[]};
export function AdventDemoSurface({data}:{data:Demo}){
 const [openingDay,setOpeningDay]=useState<number|null>(null),[date,setDate]=useState(24),[selected,setSelected]=useState(1),[opened,setOpened]=useState<number[]>([]),[visible,setVisible]=useState(false),[reward,setReward]=useState<Reward|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);

 const days=Array.from({length:24},(_,i)=>({day:i+1,claimed:opened.includes(i+1),unlocked:date>=i+1&&date<=24}));
 const coins=opened.reduce((n,d)=>n+(data?.rewards[d-1].room||0),0),stars=opened.reduce((n,d)=>n+(data?.rewards[d-1].daily||0),0),skins=opened.filter(d=>data?.rewards[d-1].skin).length;
 function select(day:number){
  if(openingDay)return;setSelected(day);setReward(null);
  if(days[day-1].unlocked&&!days[day-1].claimed){setOpened(o=>o.includes(day)?o:[...o,day]);setOpeningDay(day);setVisible(false);timer.current=setTimeout(()=>{setOpeningDay(null);setReward(data.rewards[day-1]);timer.current=null;},matchMedia('(prefers-reduced-motion: reduce)').matches?1500:GIFT_REVEAL_MS);}
  else setVisible(true);
 }
 return <div className="advent-demo"><section className="stats-panel"><p className="stats-eyebrow">NOËL · BAC À SABLE ADMIN</p><h2>La fresque de l’avent — mode démo</h2><p>Les 24 cases sont ouvertes au test, avec de fausses ouvertures et un aperçu des récompenses. Aucun crédit, achat ou cadeau réel n’est créé. Recharger la page efface la simulation.</p><div className="advent-demo-controls"><label>Jour simulé<select value={date} onChange={e=>{setDate(Number(e.target.value));setReward(null);}}><option value={0}>Avant le 1er décembre</option>{Array.from({length:24},(_,i)=><option key={i} value={i+1}>{i+1} décembre</option>)}<option value={25}>Après le 31 décembre · terminé</option></select></label><button className="stats-btn" onClick={()=>setDate(d=>Math.min(24,d+1))} disabled={date>=24}>Jour suivant</button><button className="stats-btn" onClick={()=>setDate(24)}>Rendre les 24 cases ouvrables</button><button className="stats-btn quiet" onClick={()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;setOpeningDay(null);setOpened([]);setReward(null);setVisible(false);setDate(24);setSelected(1);}}>Recommencer</button></div><p className="advent-demo-totals"><strong>Portefeuille fictif</strong> · {coins} pièces · {stars} étoiles · {skins} cosmétiques · {opened.length}/24 cadeaux</p></section>
 {data&&<><div className="advent-scene-wrap"><div className="advent-scene-top"><span>DÉMO ADMIN — SANS RÉCOMPENSE RÉELLE</span><span>{date===0?'AVANT DÉCEMBRE':date===25?'CALENDRIER TERMINÉ':date+' DÉCEMBRE'}</span></div><AdventFresco days={days} selected={selected} onSelect={select} openingDay={openingDay}/></div>{reward&&!visible&&<div className="fresco-result-note" role="status"><span>Case {reward.day} ouverte dans la fresque · test uniquement, aucun cadeau attribué.</span><button type="button" onClick={()=>setVisible(true)}>Voir l’aperçu fictif</button></div>}<div className="advent-demo-quick">{days.map(d=><button type="button" key={d.day} onClick={()=>select(d.day)} aria-label={`Tester le cadeau ${d.day}`} className={d.claimed?'opened':d.unlocked?'available':''}>{d.claimed?'✓ ':''}{d.day}</button>)}</div>
 <details className="stats-panel"><summary>Programme des 24 cadeaux</summary><div className="stats-table-scroll"><table><thead><tr><th>Jour</th><th>Pièces</th><th>Étoiles</th><th>Cosmétique</th></tr></thead><tbody>{data.rewards.map(r=><tr key={r.day}><th>{r.day} décembre</th><td>{r.room}</td><td>{r.daily}</td><td>{r.skinName||'—'}</td></tr>)}</tbody></table></div></details>
 <details className="stats-panel"><summary>Les 25 phrases de Noël · chants, films et traditions</summary><div className="advent-demo-phrases">{data.phrases.map(q=><article key={q.day}><small>{q.day} décembre · {q.category}</small><strong>{q.answer}</strong><p>{q.hint}</p></article>)}</div></details></>}
 {visible&&data&&<AdventGiftDialog onClose={()=>setVisible(false)}><aside className="advent-card"><p className="advent-eyebrow">DÉMO · CADEAU FICTIF</p><div className="advent-day-number">{String(selected).padStart(2,'0')}<small>décembre</small></div>{reward?<><h2>La surprise est ouverte !</h2><div className="advent-reward">{reward.room>0&&<CurrencyAmount amount={reward.room} currency="room"/>}{reward.daily>0&&<CurrencyAmount amount={reward.daily} currency="daily"/>}{reward.skin&&<div className="advent-skin"><Avatar value={previewItem(DEFAULT_AVATAR,reward.skin)} animated={false}/><strong>{reward.skinName}</strong></div>}</div><p>Simulation uniquement. Ton vrai compte n’a pas été modifié.</p><button className="advent-primary" onClick={()=>{setVisible(false);setReward(null);setSelected(Math.min(24,selected+1));}}>Fermer et tester la case suivante</button></>:<><h2>{days[selected-1].claimed?'Déjà ouvert dans cette démo':days[selected-1].unlocked?'Ouvrir cette surprise ?':'Ce cadeau est verrouillé'}</h2><p>{days[selected-1].unlocked?'Teste l’ouverture et la présentation du cadeau. Le portefeuille de démonstration ne peut recevoir chaque cadeau qu’une fois.':date===25?'Le calendrier est terminé dans cette simulation.':`Choisis au moins le ${selected} décembre dans le sélecteur pour tester cette case.`}</p><button className="advent-primary" disabled={!days[selected-1].unlocked} onClick={()=>{setOpened(o=>o.includes(selected)?o:[...o,selected]);setReward(data.rewards[selected-1]);}}>{days[selected-1].claimed?'Revoir le cadeau fictif':'Ouvrir le cadeau fictif'}</button></>}</aside></AdventGiftDialog>}
 </div>;
}

export default function AdventDemoPanel(){
 const [data,setData]=useState<Demo|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const controller=new AbortController();setError('');fetch('/api/admin/advent-demo',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])}).then(async r=>{const b=await r.json() as Demo&{error?:string};if(!r.ok)throw Error(b.error||'Démo indisponible.');if(!controller.signal.aborted)setData(b);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});return()=>controller.abort();},[retry]);
 if(error)return <section className="stats-panel"><p className="stats-error" role="alert">{error}</p><button className="stats-btn" onClick={()=>setRetry(n=>n+1)}>Réessayer</button></section>;
 return data?<AdventDemoSurface data={data}/>:<p role="status">Chargement de la démo de Noël…</p>;
}
