'use client';
import {useEffect,useState} from 'react';
import {QuizOrder,QuizAssociations} from './QuizManipulation';
import tunes from '../../lib/quiz-tunes.json';
import {QUIZ_FORMATS} from '../../lib/quiz-formats';
export type QuizPrompt={sources?:string[];id:string;type:string;prompt:string;visual?:string;tiles?:string[][];tune?:string;src?:string;options?:string[];items?:string[];pairLabels?:string[];pairOptions?:string[];unit?:string;tolerance?:number;explain?:string};
type Props={question:QuizPrompt;roundKey:string;remaining:number;disabled:boolean;sound:boolean;context:()=>AudioContext|null;onAnswer:(text:string)=>Promise<void>;reveal?:boolean;answer?:string};
export default function QuizQuestion({question:q,roundKey,remaining,disabled,sound,context,onAnswer,reveal,answer}:Props){
 const [number,setNumber]=useState(''),[audioError,setAudioError]=useState('');
 useEffect(()=>{setNumber('');},[roundKey]);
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
 const locked=disabled||reveal;
 return <div className="quiz-question"><div className="category-chip">{QUIZ_FORMATS[q.type]||q.type}</div><h2>{q.prompt}</h2>
 {q.visual&&<div className="quiz-visual" aria-label="Énigme en emojis">{q.visual}</div>}
 {q.tiles&&<div className="quiz-tiles">{q.tiles.map((tile,i)=><span key={i} aria-label={'Élément '+(i+1)+' du rébus'}>{tile[0]}</span>)}</div>}
 {q.src&&<img className="quiz-image" src={q.src} alt="Image à identifier" />}
 {q.tune&&<><button type="button" className="quiz-listen" onClick={()=>void listen()}>♫ Écouter la mélodie</button><p>Mélodie rejouée · le chrono reste commun au salon.</p>{audioError&&<p role="alert">{audioError}</p>}</>}
 {q.options&&<div className="quiz-options">{q.options.map((option,i)=><button key={option} disabled={locked} onClick={()=>void onAnswer(option)}><b>{String.fromCharCode(65+i)}</b>{option}</button>)}</div>}
 {q.type==='order'&&<QuizOrder key={roundKey} items={q.items||[]} locked={!!locked} onAnswer={onAnswer}/>}
 {q.type==='match'&&<QuizAssociations key={roundKey} labels={q.pairLabels||[]} options={q.pairOptions||[]} locked={!!locked} onAnswer={onAnswer}/>}
 {q.type==='estimate'&&<form className="quiz-estimate" onSubmit={e=>{e.preventDefault();if(number.trim())void onAnswer(number);}}><label>Ton estimation en {q.unit}<input aria-label="Ton estimation" inputMode="decimal" value={number} disabled={locked} onChange={e=>setNumber(e.target.value)} required maxLength={20}/></label><span>Tolérance ± {q.tolerance} {q.unit}</span><button className="primary" disabled={locked||!number.trim()}>Valider</button></form>}
 {reveal?<div className="quiz-correction" role="status"><h3>{answer}</h3><p>{q.explain}</p>{q.sources&&<div className="quiz-sources">{q.sources.map((url,i)=><a key={url} href={url} target="_blank" rel="noopener noreferrer">Source {q.sources!.length>1?i+1:""} ↗</a>)}<small>Questions adaptées des sources citées · Wikipédia / Wiktionnaire, contributeurs, CC BY-SA 4.0 ; descriptions Wikidata, CC0.</small></div>}</div>:<p>{disabled?'Réponse enregistrée. Les autres joueurs terminent leur question.':q.options?'Choisis une réponse.':!['order','match','estimate'].includes(q.type)?'Écris ta réponse dans le fil du salon.':''}</p>}
 </div>;
}
