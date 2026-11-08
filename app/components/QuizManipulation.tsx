'use client';
import {reorderQuizCards,assignQuizCard} from '../../lib/quiz-arrangement';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';

// Move whole cards with Pointer Events: mouse, pen and touch share the same rules.
function useCardDrag(locked:boolean,onDrop:(value:string,target:string)=>void){
 const board=useRef<HTMLDivElement>(null);
 const gesture=useRef<{value:string;x:number;y:number;startX:number;startY:number;active:boolean}|null>(null);
 const [drag,setDrag]=useState<{value:string;x:number;y:number;target:string}|null>(null);
 const suppressClick=useRef(0);
 function targetAt(x:number,y:number){const target=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-quiz-drop]');return target&&board.current?.contains(target)?target.dataset.quizDrop||'':'';}
 function cancel(){gesture.current=null;setDrag(null);}
 useEffect(()=>{if(locked)cancel();},[locked]);
 useEffect(()=>{
  if(!drag)return;
  let frame=0;
  function scroll(){
   const current=gesture.current;if(!current?.active)return;
   // Scroll the nearest scrollable parent while holding a card at its edge.
   let element=board.current?.parentElement;
   while(element){const style=getComputedStyle(element);if(/auto|scroll/.test(style.overflowY)&&element.scrollHeight>element.clientHeight)break;element=element.parentElement;}
   const rect=element?.getBoundingClientRect(),top=Math.max(0,rect?.top||0),bottom=Math.min(innerHeight,rect?.bottom||innerHeight);
   const amount=current.y<top+48?-10:current.y>bottom-48?10:0;
   if(amount){if(element)element.scrollBy(0,amount);else window.scrollBy(0,amount);const target=targetAt(current.x,current.y);setDrag(old=>old&&old.target!==target?{...old,target}:old);}
   frame=requestAnimationFrame(scroll);
  }
  frame=requestAnimationFrame(scroll);return()=>cancelAnimationFrame(frame);
 },[!!drag]);
 function handlers(value:string){return {
  onPointerDown:(event:ReactPointerEvent<HTMLButtonElement>)=>{if(locked||!event.isPrimary||event.button!==0)return;event.currentTarget.setPointerCapture(event.pointerId);gesture.current={value,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,active:false};},
  onPointerMove:(event:ReactPointerEvent<HTMLButtonElement>)=>{const current=gesture.current;if(!current||locked)return;current.x=event.clientX;current.y=event.clientY;if(Math.hypot(current.x-current.startX,current.y-current.startY)>6)current.active=true;if(current.active){event.preventDefault();setDrag({value:current.value,x:current.x,y:current.y,target:targetAt(current.x,current.y)});}},
  onPointerUp:(event:ReactPointerEvent<HTMLButtonElement>)=>{const current=gesture.current;cancel();if(current?.active){suppressClick.current=Date.now()+350;const target=targetAt(event.clientX,event.clientY);if(target&&!locked)onDrop(current.value,target);}},
  onPointerCancel:cancel,
  onLostPointerCapture:()=>{if(gesture.current)cancel();},
 };}
 return {board,drag,handlers,cancel,canClick:()=>Date.now()>suppressClick.current,ghost:drag?<div className="quiz-drag-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true"><span>⠿</span>{drag.value}</div>:null};
}

export function QuizOrder({items,locked,onAnswer}:{items:string[];locked:boolean;onAnswer:(answer:string)=>Promise<void>}){
 const [order,setOrder]=useState(items),[selected,setSelected]=useState(''),[notice,setNotice]=useState('');
 function place(value:string,target:string){const index=Number(target);if(locked||!Number.isInteger(index)||index<0||index>=order.length)return;setOrder(previous=>reorderQuizCards(previous,value,index));setSelected('');setNotice(`${value}, position ${index+1} sur ${order.length}.`);}
 const dnd=useCardDrag(locked,place);
 function pick(item:string,index:number){if(!dnd.canClick())return;if(selected===item)setSelected('');else if(selected)place(selected,String(index));else{setSelected(item);setNotice(`${item} sélectionné. Choisis sa nouvelle position.`);}}
 return <div ref={dnd.board} className="quiz-manipulation" onKeyDown={event=>{if(event.key==='Escape'){dnd.cancel();setSelected('');setNotice('Déplacement annulé.');}}}>
  <p className="quiz-drag-help">Glisse les cartes pour les remettre dans l’ordre.<span>Ou sélectionne une carte, puis sa nouvelle position.</span></p>
  <ol className="quiz-sort-list" aria-label="Ordre proposé">{order.map((item,index)=><li key={item} data-quiz-drop={String(index)} className={(dnd.drag?.target===String(index)?'drop-active ':'')+(dnd.drag?.value===item?'is-dragging':'')}><button type="button" className={'quiz-drag-card'+(selected===item?' is-selected':'')} disabled={locked} aria-pressed={selected===item} aria-label={`${item}, position ${index+1} sur ${order.length}`} {...dnd.handlers(item)} onClick={()=>pick(item,index)}><b className="quiz-position">{index+1}</b><span>{item}</span><span className="quiz-grip" aria-hidden="true">⠿</span></button></li>)}</ol>
  <div className="quiz-manipulation-footer"><span>Modifiable jusqu’à validation</span><button type="button" className="primary" disabled={locked} onClick={()=>void onAnswer(JSON.stringify(order))}>Valider cet ordre</button></div>
  <span className="sr-only" role="status" aria-live="polite">{notice}</span>{dnd.ghost}
 </div>;
}

export function QuizAssociations({labels,options,locked,onAnswer}:{labels:string[];options:string[];locked:boolean;onAnswer:(answer:string)=>Promise<void>}){
 const [pairs,setPairs]=useState<string[]>(()=>labels.map(()=>'')),[selected,setSelected]=useState(''),[notice,setNotice]=useState('');
 function place(value:string,target:string){
  if(locked)return;
  if(target==='bank'){setPairs(previous=>assignQuizCard(previous,value,'bank'));setSelected('');setNotice(`${value} remis dans les cartes disponibles.`);return;}
  const index=Number(target);if(!Number.isInteger(index)||index<0||index>=labels.length)return;
  setPairs(previous=>assignQuizCard(previous,value,index));setSelected('');setNotice(`${value} associé à ${labels[index]}.`);
 }
 const dnd=useCardDrag(locked,place),filled=pairs.filter(Boolean).length;
 function pick(value:string){if(!dnd.canClick())return;setSelected(previous=>previous===value?'':value);setNotice(`${value} sélectionné. Choisis une case.`);}
 return <div ref={dnd.board} className="quiz-manipulation" onKeyDown={event=>{if(event.key==='Escape'){dnd.cancel();setSelected('');setNotice('Déplacement annulé.');}}}>
  <p className="quiz-drag-help">Glisse chaque carte vers la bonne case.<span>Ou sélectionne une carte, puis touche la case souhaitée.</span></p>
  <div className={'quiz-card-bank'+(dnd.drag?.target==='bank'?' drop-active':'')} data-quiz-drop="bank" role="group" aria-label="Cartes à associer">
   {options.map(value=>pairs.includes(value)?<div key={value} className="quiz-bank-placeholder" aria-label={value+' : carte placée'}><span aria-hidden="true">✓</span><span>Carte placée</span></div>:<button key={value} type="button" className={'quiz-drag-card quiz-token'+(selected===value?' is-selected':'')} disabled={locked} aria-pressed={selected===value} {...dnd.handlers(value)} onClick={()=>pick(value)}><span>{value}</span><span className="quiz-grip" aria-hidden="true">⠿</span></button>)}
  </div>
  <div className="quiz-match-list">{labels.map((label,index)=><div key={label} className={'quiz-match-row'+(dnd.drag?.target===String(index)?' drop-active':'')} data-quiz-drop={String(index)}><span className="quiz-match-label">{label}</span><span className="quiz-match-link" aria-hidden="true">↔</span><div className="quiz-match-slot"><button type="button" className={'quiz-drag-card quiz-slot'+(!pairs[index]?' is-empty':'')+(selected===pairs[index]&&pairs[index]?' is-selected':'')} disabled={locked} aria-label={`${label} : ${pairs[index]||'case vide'}`} aria-pressed={!!pairs[index]&&selected===pairs[index]} {...(pairs[index]?dnd.handlers(pairs[index]):{})} onClick={()=>{if(!dnd.canClick())return;if(selected)place(selected,String(index));else if(pairs[index])pick(pairs[index]);}}><span>{pairs[index]||'Dépose une carte ici'}</span><span className="quiz-grip" aria-hidden="true">{pairs[index]?'⠿':'+'}</span></button>{pairs[index]?<button type="button" className="quiz-unpair" disabled={locked} aria-label={`Retirer ${pairs[index]} de ${label}`} onClick={()=>place(pairs[index],'bank')}>×</button>:<span className="quiz-unpair-placeholder" aria-hidden="true"/>}</div></div>)}</div>
  <div className="quiz-manipulation-footer"><span>{filled} / {labels.length} associations</span><button type="button" className="primary" disabled={locked||filled!==labels.length} onClick={()=>void onAnswer(JSON.stringify(pairs))}>Valider les associations</button></div>
  <span className="sr-only" role="status" aria-live="polite">{notice}</span>{dnd.ghost}
 </div>;
}
