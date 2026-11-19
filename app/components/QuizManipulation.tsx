'use client';
import {reorderQuizCards,assignQuizCard} from '../../lib/quiz-arrangement';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';

// The gaps between rows are valid drop positions as well. On a phone, a fingertip
// often lands between two adjacent cards even when the intended row is clear.
function orderTarget(board:HTMLDivElement, x:number, y:number) {
 const list = board.querySelector('.quiz-sort-list');
 if (!list) return '';
 const bounds = list.getBoundingClientRect();
 if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return '';
 const rows = Array.from(list.children);
 let nearest = 0, bestDistance = Infinity;
 rows.forEach((row, index) => {
  const rect = row.getBoundingClientRect();
  const distance = Math.abs(y - (rect.top + rect.bottom) / 2);
  if (distance < bestDistance) {nearest = index; bestDistance = distance;}
 });
 return rows.length ? String(nearest) : '';
}

// Move whole cards with Pointer Events: mouse, pen and touch share the same rules.
function useCardDrag(locked:boolean,onDrop:(value:string,target:string)=>void, displayText:(value:string)=>string = value=>value, gapTarget?:(board:HTMLDivElement,x:number,y:number)=>string){
 const board=useRef<HTMLDivElement>(null);
 const gesture=useRef<{pointerId:number;value:string;x:number;y:number;startX:number;startY:number;active:boolean}|null>(null);
 const [drag,setDrag]=useState<{value:string;x:number;y:number;target:string}|null>(null);
 const suppressClick=useRef(false);
 function targetAt(x:number,y:number){
  const root=board.current;
  if(!root)return '';
  const target=root.ownerDocument.elementFromPoint(x,y)?.closest<HTMLElement>('[data-quiz-drop]');
  if(target&&root.contains(target))return target.dataset.quizDrop||'';
  return gapTarget?.(root,x,y)||'';
 }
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
  onPointerDown:(event:ReactPointerEvent<HTMLButtonElement>)=>{if(locked||!event.isPrimary||event.button!==0)return;suppressClick.current=false;event.currentTarget.setPointerCapture(event.pointerId);gesture.current={pointerId:event.pointerId,value,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,active:false};},
  onPointerMove:(event:ReactPointerEvent<HTMLButtonElement>)=>{const current=gesture.current;if(!current||current.pointerId!==event.pointerId||locked)return;current.x=event.clientX;current.y=event.clientY;if(Math.hypot(current.x-current.startX,current.y-current.startY)>6)current.active=true;if(current.active){event.preventDefault();setDrag({value:current.value,x:current.x,y:current.y,target:targetAt(current.x,current.y)});}},
  onPointerUp:(event:ReactPointerEvent<HTMLButtonElement>)=>{const current=gesture.current;if(current?.pointerId!==event.pointerId)return;cancel();if(current.active){suppressClick.current=true;const target=targetAt(event.clientX,event.clientY);if(target&&!locked)onDrop(current.value,target);}},
  onPointerCancel:(event:ReactPointerEvent<HTMLButtonElement>)=>{if(gesture.current?.pointerId===event.pointerId)cancel();},
  onLostPointerCapture:(event:ReactPointerEvent<HTMLButtonElement>)=>{if(gesture.current?.pointerId===event.pointerId)cancel();},
 };}
 return {board,drag,handlers,cancel,canClick:(detail:number)=>!detail||!suppressClick.current,ghost:drag?<div className="quiz-drag-ghost" style={{left:drag.x,top:drag.y}} aria-hidden="true"><span>⠿</span>{displayText(drag.value)}</div>:null};
}

export function QuizOrder({items,locked,onAnswer}:{items:string[];locked:boolean;onAnswer:(answer:string)=>Promise<void>}){
 const [order,setOrder]=useState(items), [selected,setSelected]=useState(''), [notice,setNotice]=useState('');
 function place(value:string,index:number) {
  if(locked || !Number.isInteger(index) || index<0 || index>=order.length)return;
  setOrder(previous=>reorderQuizCards(previous,value,index));
  setSelected('');
  setNotice(`${value}, position ${index+1} sur ${order.length}.`);
 }
 const dnd=useCardDrag(locked,(value,target)=>place(value,Number(target)),undefined,orderTarget);
 function pick(item:string,index:number) {
  if(locked)return;
  if(selected===item)setSelected('');
  else if(selected)place(selected,index);
  else {setSelected(item);setNotice(`${item} sélectionné. Choisis sa nouvelle position.`);}
 }
 return <div ref={dnd.board} className="quiz-manipulation" onKeyDown={event=>{
  if(event.key==='Escape'){dnd.cancel();setSelected('');setNotice('Déplacement annulé.');}
 }}>
  <p className="quiz-drag-help">Glisse les cartes ou utilise les flèches pour les classer.</p>
  <ol className="quiz-sort-list" aria-label="Ordre proposé">
   {order.map((item,index)=><li key={item} data-quiz-drop={String(index)}
    className={(dnd.drag?.target===String(index)?'drop-active ':'')+(dnd.drag?.value===item?'is-dragging':'')}>
    <button type="button" className={'quiz-drag-card'+(selected===item?' is-selected':'')} disabled={locked}
     aria-pressed={selected===item} aria-label={`${item}, position ${index+1} sur ${order.length}`}
     {...dnd.handlers(item)} onClick={event=>{if(dnd.canClick(event.detail))pick(item,index);}}
     onKeyDown={event=>{
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){
       event.preventDefault();
       place(item,index+(event.key==='ArrowUp'?-1:1));
      }
     }}>
     <b className="quiz-position">{index+1}</b><span>{item}</span><span className="quiz-grip" aria-hidden="true">⠿</span>
    </button>
    <button type="button" className="quiz-step" aria-label={'Monter '+item} disabled={locked||index===0}
     onClick={()=>place(item,index-1)}><span aria-hidden="true">↑</span></button>
    <button type="button" className="quiz-step" aria-label={'Descendre '+item} disabled={locked||index===order.length-1}
     onClick={()=>place(item,index+1)}><span aria-hidden="true">↓</span></button>
   </li>)}
  </ol>
  <div className="quiz-manipulation-footer"><span>{order.length} cartes</span><button type="button" className="primary" disabled={locked} onClick={()=>void onAnswer(JSON.stringify(order))}>Valider cet ordre</button></div>
  <span className="sr-only" role="status" aria-live="polite">{notice}</span>{dnd.ghost}
 </div>;
}

const linkColours = ['#3c7359','#a45837','#506e9a','#876081','#877337'];

export function QuizAssociations({labels, options, locked, onAnswer}: {
 labels:string[]; options:string[]; locked:boolean; onAnswer:(answer:string)=>Promise<void>;
}) {
 const [pairs, setPairs] = useState<string[]>(() => labels.map(() => ''));
 const [selected, setSelected] = useState(''), [notice, setNotice] = useState('');
 const textFor = (key:string) => (key[0] === 'L' ? labels : options)[Number(key.slice(1))];
 function connect(from:string, to:string) {
  if (locked || !to || from[0] === to[0]) return;
  const labelKey = from[0] === 'L' ? from : to;
  const optionKey = from[0] === 'R' ? from : to;
  const index = Number(labelKey.slice(1)), value = textFor(optionKey);
  if (!value || index < 0 || index >= labels.length) return;
  const removing = pairs[index] === value;
  setPairs(previous => assignQuizCard(previous, value, removing ? 'bank' : index));
  setSelected('');
  setNotice(removing ? 'Lien retiré.' : labels[index] + ' relié à ' + value + '.');
 }
 const dnd = useCardDrag(locked, connect, textFor);
 const filled = pairs.filter(Boolean).length;
 function endpoint(key:string, title:string, assigned:number) {
  const left = key[0] === 'L';
  const linked = assigned >= 0;
  const number = left ? Number(key.slice(1))+1 : assigned+1;
  const description = left ? title + ' : ' + (pairs[number-1] || 'case vide') :
    title + (linked ? ', relié à ' + labels[assigned] : ', libre');
  return <button type="button" key={key} className="quiz-endpoint" disabled={locked}
   data-quiz-drop={key} data-linked={linked} data-target={dnd.drag?.target === key && dnd.drag.value[0] !== key[0]}
   aria-label={description} aria-pressed={selected === key} style={linked ? {borderColor:linkColours[assigned%linkColours.length]} : undefined}
   {...dnd.handlers(key)} onClick={event => {
    if (!dnd.canClick(event.detail)) return;
    if (selected && selected[0] !== key[0]) connect(selected,key);
    else {setSelected(selected === key ? '' : key);setNotice(selected === key ? '' : title + ' sélectionné.');}
   }}>
   <span>{title}</span><b aria-hidden="true">{left || linked ? number : '○'}</b>
  </button>;
 }
 return <div ref={dnd.board} className="quiz-manipulation" onKeyDown={event => {
  if (event.key === 'Escape') {dnd.cancel();setSelected('');setNotice('Sélection annulée.');}
 }}>
  <p className="quiz-drag-help">Relie les deux colonnes en glissant ou en touchant deux cartes.</p>
  <div className="quiz-links" style={{'--pair-count':labels.length} as React.CSSProperties}>
   <div className="quiz-endpoints left">{labels.map((name,i) => endpoint('L'+i,name,pairs[i] ? i : -1))}</div>
   <svg className="quiz-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {pairs.map((value,i) => {
     const j = options.indexOf(value);
     if (j < 0) return null;
     const y1 = 100*(i+.5)/labels.length, y2 = 100*(j+.5)/options.length;
     return <path key={i} d={`M0,${y1} C40,${y1} 60,${y2} 100,${y2}`} fill="none" stroke={linkColours[i%linkColours.length]} strokeWidth="2" vectorEffect="non-scaling-stroke"/>;
    })}
   </svg>
   <div className="quiz-endpoints right">{options.map((name,i) => endpoint('R'+i,name,pairs.indexOf(name)))}</div>
  </div>
  <div className="quiz-manipulation-footer"><span>{filled} / {labels.length}</span>
   <button type="button" className="primary" disabled={locked || filled !== labels.length}
    onClick={() => void onAnswer(JSON.stringify(pairs))}>Valider les associations</button>
  </div>
  <span className="sr-only" role="status" aria-live="polite">{notice}</span>{dnd.ghost}
 </div>;
}
