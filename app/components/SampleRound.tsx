'use client';
import {useState} from 'react';
import {Check,CornerDownLeft,X} from 'lucide-react';

// These examples are local. They never start a match or submit a score.
const key=(value:string)=>value.normalize('NFD').toLowerCase().replace(/œ/g,'oe').replace(/[^a-z0-9]/g,'');

export default function SampleRound({prompt,answer,options}:{prompt:string;answer:string;options?:string[]}){
 const [draft,setDraft]=useState('');
 const [guess,setGuess]=useState('');
 const correct=!!guess&&key(guess)===key(answer);
 return <section aria-labelledby="sample-prompt">
  <h2 id="sample-prompt">{prompt}</h2>
  {options?<div className="sample-options">{options.map(option=>
   <button key={option} type="button" disabled={correct}
    data-result={guess===option?(correct?'right':'wrong'):undefined}
    onClick={()=>setGuess(option)}>
    {guess===option&&(correct?<Check size={18} aria-hidden="true"/>:<X size={18} aria-hidden="true"/>)}
    {option}
   </button>
  )}</div>:<form className="sample-answer" onSubmit={event=>{
   event.preventDefault();if(key(draft))setGuess(draft);
  }}>
   <input aria-label="Ta réponse" placeholder="Ta réponse" maxLength={100} value={draft} autoComplete="off"
    disabled={correct} onChange={event=>{setDraft(event.target.value);setGuess('');}}/>
   <button type="submit" disabled={!key(draft)||correct} aria-label="Vérifier ma réponse"><CornerDownLeft size={18} aria-hidden="true"/></button>
  </form>}
  <div className="sample-feedback">
   <span role="status">{guess&&(correct?'Bravo ! '+answer:'Essaie encore')}</span>
   {!correct&&<details><summary>Solution</summary><strong>{answer}</strong></details>}
  </div>
 </section>;
}
