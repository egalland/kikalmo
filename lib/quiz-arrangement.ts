/** Move a card into the requested final position without losing another card. */
export function reorderQuizCards(cards:string[],value:string,index:number){
 if(!cards.includes(value)||!Number.isInteger(index)||index<0||index>=cards.length)return cards;
 const next=cards.filter(card=>card!==value);next.splice(index,0,value);return next;
}
/** Occupied slots swap; a displaced bank card becomes available again. */
export function assignQuizCard(slots:string[],value:string,index:number|'bank'){
 if(!value)return slots;
 if(index==='bank')return slots.map(card=>card===value?'':card);
 if(!Number.isInteger(index)||index<0||index>=slots.length)return slots;
 const next=[...slots],old=next.indexOf(value),replaced=next[index];
 if(old>=0)next[old]=replaced;
 next[index]=value;return next;
}
