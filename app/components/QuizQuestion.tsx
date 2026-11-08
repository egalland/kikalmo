'use client';
import {useEffect,useState} from 'react';
import tunes from '../../lib/quiz-tunes.json';
import {QUIZ_FORMATS} from '../../lib/quiz-formats';
export type QuizPrompt={id:string;type:string;prompt:string;visual?:string;tiles?:string[][];tune?:string;src?:string;options?:string[];items?:string[];pairLabels?:string[];pairOptions?:string[];clues?:string[];unit?:string;tolerance?:number;explain?:string};
type Props={question:QuizPrompt;roundKey:string;remaining:number;disabled:boolean;sound:boolean;context:()=>AudioContext|null;onAnswer:(text:string)=>Promise<void>;reveal?:boolean;answer?:string};
export default function QuizQuestion({question:q,roundKey,remaining,disabled,sound,context,onAnswer,reveal,answer}:Props){
 const [order,setOrder]=useState<string[]>([]),[pairs,setPairs]=useState<string[]>([]),[number,setNumber]=useState(''),[audioError,setAudioError]=useState('');
 useEffect(()=>{setOrder(q.items||[]);setPairs(q.pairLabels?.map(()=>'')||[]);setNumber('');},[roundKey]);
 async function listen(){
  try{
   const ac=context();if(!ac)throw Error('Le son est indisponible sur ce navigateur.');await ac.resume();
   if(ac.state!=='running')throw Error('Active le son pour écouter la mélodie.');
   const tune=(tunes as Record<string,{bpm:number;notes:(string|number)[][]}>)[q.tune||''];if(!tune)return;
   stop();let at=ac.currentTime+.03;
   for(const [note,beats] of tune.notes){const match=String(note).match(/^([A-G])([#b]?)(\d)$/)!;const semitone=({C:0,D:2,E:4,F:5,G:7,A:9,B:11} as Record<string,number>)[match[1]]+(match[2]==='#'?1:match[2]==='b'?-1:0);const duration=60/tune.bpm*Number(beats);const oscillator=ac.createOscillator(),gain=ac.createGain();oscillator.type='triangle';oscillator.frequency.value=440*2**((((Number(match[3])+1)*12+semitone)-69)/12);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.12,at+.015);gain.gain.exponentialRampToValueAtTime(.001,at+duration*.88);oscillator.connect(gain);gain.connect(ac.destination);oscillator.start(at);oscillator.stop(at+duration);voices.push(oscillator);at+=duration;}
   setAudioError('');
  }catch(e){setAudioError((e as Error).message);}
 }
 const [voices]=useState<OscillatorNode[]>([]);
 function stop(){for(const voice of voices.splice(0))try{voice.stop();voice.disconnect();}catch{}}
 useEffect(()=>{if(q.tune&&sound&&!reveal&&!disabled)void listen();return stop;},[roundKey,reveal,disabled]);
 function move(index:number,delta:number){setOrder(previous=>{const next=[...previous];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next;});}
 const locked=disabled||reveal;
 return <div className="quiz-question"><div className="category-chip">{QUIZ_FORMATS[q.type]||q.type}</div><h2>{q.prompt}</h2>
 {q.visual&&<div className="quiz-visual" aria-label="Indices en emojis">{q.visual}</div>}
 {q.tiles&&<div className="quiz-tiles">{q.tiles.map((tile,i)=><span key={i} aria-label={tile[1]||undefined}>{tile[0]}</span>)}</div>}
 {q.src&&<img className="quiz-image" src={q.src} alt="Image à identifier" style={{filter:reveal?'none':`blur(${Math.max(0,remaining-7)/4}px)`}}/>}
 {q.tune&&<><button type="button" className="quiz-listen" onClick={()=>void listen()}>♫ Écouter la mélodie</button><p>Mélodie rejouée · le chrono reste commun au salon.</p>{audioError&&<p role="alert">{audioError}</p>}</>}
 {q.clues&&<ol className="quiz-clues">{q.clues.map((clue,i)=><li key={i}>{clue}</li>)}</ol>}
 {q.options&&<div className="quiz-options">{q.options.map((option,i)=><button key={option} disabled={locked} onClick={()=>void onAnswer(option)}><b>{String.fromCharCode(65+i)}</b>{option}</button>)}</div>}
 {q.type==='order'&&<><ol className="quiz-order">{order.map((item,i)=><li key={item}><span>{item}</span><button aria-label={'Monter '+item} disabled={locked||i===0} onClick={()=>move(i,-1)}>↑</button><button aria-label={'Descendre '+item} disabled={locked||i===order.length-1} onClick={()=>move(i,1)}>↓</button></li>)}</ol><button className="primary" disabled={locked} onClick={()=>void onAnswer(JSON.stringify(order))}>Valider cet ordre</button></>}
 {q.type==='match'&&<><div className="quiz-pairs">{q.pairLabels?.map((label,i)=><label key={label}>{label}<select aria-label={label} value={pairs[i]||''} disabled={locked} onChange={e=>setPairs(previous=>previous.map((v,j)=>j===i?e.target.value:v))}><option value="">Choisir…</option>{q.pairOptions?.map(option=><option key={option}>{option}</option>)}</select></label>)}</div><button className="primary" disabled={locked||pairs.some(v=>!v)} onClick={()=>void onAnswer(JSON.stringify(pairs))}>Valider les associations</button></>}
 {q.type==='estimate'&&<form className="quiz-estimate" onSubmit={e=>{e.preventDefault();if(number.trim())void onAnswer(number);}}><label>Ton estimation en {q.unit}<input aria-label="Ton estimation" inputMode="decimal" value={number} disabled={locked} onChange={e=>setNumber(e.target.value)} required maxLength={20}/></label><span>Tolérance ± {q.tolerance} {q.unit}</span><button className="primary" disabled={locked||!number.trim()}>Valider</button></form>}
 {reveal?<div className="quiz-correction" role="status"><h3>{answer}</h3><p>{q.explain}</p></div>:<p>{disabled?'Réponse enregistrée. Les autres joueurs terminent leur question.':q.options?'Choisis une réponse.':!['order','match','estimate'].includes(q.type)?'Écris ta réponse dans le fil du salon.':''}</p>}
 </div>;
}
