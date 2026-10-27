import {readFileSync,writeFileSync} from 'node:fs';
const bank=JSON.parse(readFileSync('lib/question-bank.json','utf8'));
const clues=JSON.parse(readFileSync('lib/question-clues.json','utf8'));
const sources=JSON.parse(readFileSync('lib/question-clue-sources.json','utf8'));
const selection=JSON.parse(readFileSync('data/accessible-selection.json','utf8'));
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]/g,'');
const entries=selection.indexes.map(i=>bank[i]).filter(q=>q.theme==='expressions').slice(0,85).map(q=>{
 const key='expressions:'+normalize(q.answer),words=q.answer.split(/\s+/).length;
 const hint=clues[key];if(!hint||normalize(hint).includes(normalize(q.answer)))throw Error('Missing safe clue: '+q.answer);
 const source=sources[key]||'';
 return {answer:q.answer,theme:'daily',hint,dailyHint:`Expression de ${words} mots. Le premier mot commence par « ${q.answer[0].toLocaleUpperCase('fr')} ».`,wiki:source.startsWith('https://fr.wiktionary.org/wiki/')?source:'',...(q.aliases?{aliases:q.aliases}:{})};
});
// Retain a small set of familiar, previously sourced daily expressions and their credits.
const extras=JSON.parse(readFileSync('data/daily-expansion-100.json','utf8')).entries;
const extraNames=['Arriver comme un cheveu sur la soupe','Avoir le rythme dans la peau','Avoir les yeux en face des trous','Avoir le moral dans les chaussettes','Brosser dans le sens du poil','Brûler la chandelle par les deux bouts','Il n’y a pas de quoi fouetter un chat','Jeter le bébé avec l’eau du bain','La vie n’est pas un long fleuve tranquille','Les paroles s’envolent, les écrits restent','L’argent ne tombe pas du ciel','Ne pas avoir inventé la poudre','La parole est d’argent et le silence est d’or','Fais ce que je dis, pas ce que je fais','Avoir le fin mot de l’histoire'];
for(const answer of extraNames){const q=extras.find(q=>normalize(q.answer)===normalize(answer));if(!q)throw Error('Missing reviewed daily expression: '+answer);entries.push({answer:q.answer,theme:'daily',hint:q.hint,dailyHint:`Expression de ${q.answer.split(/\s+/).length} mots. Le premier mot commence par « ${q.answer[0].toLocaleUpperCase('fr')} ».`,wiki:q.source});}
if(new Set(entries.map(q=>normalize(q.answer))).size!==100)throw Error('Daily expressions must be distinct');
if(entries.length!==100)throw Error('100 familiar daily expressions required');
writeFileSync('lib/daily-bank.ts',"import type {Question} from './game';\n// Familiar expressions, reviewed for an accessible daily challenge.\n// Existing published days are stored in daily_challenges and remain unchanged.\nexport const DAILY_QUESTIONS:(Question&{dailyHint:string})[]="+JSON.stringify(entries,null,2)+';\n');
console.log('100 familiar daily expressions, with non-spoiling clues and retained verified source URLs.');
