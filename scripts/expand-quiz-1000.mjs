import {packQuestionCatalogue} from './pack-question-catalogue.mjs';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
// This migration created the initial 1,000-question pools. Later editorial editions
// update records in place and own the live category counts.
if (existsSync('lib/quiz-bank-info.json') && ['2026-11-10-quiz-illustrated','2026-11-10-quiz-ecoute','2026-11-10-quiz-affiches'].includes(read('lib/quiz-bank-info.json')?.version)) {
 console.log('The 1,000-question pools already exist and have been revised.');
 process.exit(0);
}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]/g,'');
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const original=read('lib/question-bank.json'),clues=read('lib/question-clues.json'),urls=read('lib/question-clue-sources.json'),audit=read('data/clue-sources.json');
const categories=['cinema','people','world','animals','videogames','series','food','music','characters','expressions','objects','myths','science'];
const intros={cinema:'Quel film correspond à cette description ?',people:'De quelle personnalité s’agit-il ?',world:'Quel lieu correspond à cette description ?',animals:'Quel animal correspond à cette description ?',videogames:'Quel jeu vidéo correspond à cette description ?',series:'Quelle série correspond à cette description ?',food:'De quelle spécialité ou de quel aliment s’agit-il ?',music:'De quel artiste, groupe ou terme musical s’agit-il ?',characters:'Quel personnage correspond à cette description ?',expressions:'Quelle expression correspond à cette définition ?',objects:'Quel objet ou instrument correspond à cette description ?',myths:'Quelle figure, créature ou notion mythologique correspond à cette description ?',science:'Quel nom correspond à cette description scientifique ?'};
const stop=new Set('une des les est dans pour avec cette cet par qui que sur un du de la le et en au aux ou son sa ses il elle se à d l'.split(' '));
const tokens=s=>new Set(s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(w=>w.length>2&&!stop.has(w)));
const similarity=(a,b)=>{let common=0;for(const word of a)if(b.has(word))common++;return common/Math.max(1,Math.min(a.size,b.size));};
const byTheme=new Map(categories.map(t=>[t,[]]));
for(const q of original.filter(q=>!q.quiz)){
 const key=q.theme+':'+norm(q.answer);
 let description=(clues[key]||q.hint||'').replace(/\s+/g,' ').trim();
 // Do not turn alphabetic help, incomplete extracts or changing membership counts into questions.
 description=description.replace(/(?:,|;|\.)\s*(?:actuellement|aujourd’hui|à ce jour|qui compte actuellement|composé actuellement).*$/iu,'').trim();
 if(description.length<27||description.length>190||/commence par|lettre principale|retrouver la formule|un objet de la maison|un jeu ou une série|un personnage de cinéma|une expression française|un artiste ou un groupe|^J\.-C\.|actuellement|à ce jour|aujourd’hui|depuis (?:202[4-9]|20[3-9]\d)/iu.test(description))continue;
 if([q.answer,...q.aliases||[]].some(a=>norm(a).length>=3&&norm(description).includes(norm(a))))continue;
 const source=urls[key]||audit.entries?.[key]?.page||(q.wiki?'https://fr.wikipedia.org/wiki/'+encodeURIComponent(q.wiki):null);
 if(!source||!/^https:\/\/(?:fr|en)\.(?:wikipedia|wiktionary)\.org\//.test(source))continue;
 byTheme.get(q.theme)?.push({answer:q.answer,aliases:q.aliases||[],description,source,key,kind:audit.entries?.[key]?.kind||'editorial',tokens:tokens(description)});
}
// Sciences & nature uses scientific entries already documented in the source bank.
const scientific=/physici|chimiste|mathématic|astronom|biologi|botaniste|naturaliste|paléontolog|scientifique|géolog|médecin|informatic|inventeur|ingénieur|instrument|mesur|météorol|électron|électri|optique|télescope|microscope|montagne|fleuve|rivière|océan|volcan|glacier|désert|lac |forêt|mer |archipel/iu;
const otherScience=['people','objects','world'].flatMap(t=>byTheme.get(t).filter(f=>scientific.test(f.description)));
const animals=byTheme.get('animals');
byTheme.set('science',[...otherScience,...animals.slice(0,Math.max(500,1100-otherScience.length))]);
const generated=[],report={version:'2026-11-09-quiz-1000',targetPerTheme:1000,preservedQuiz:original.filter(q=>q.quiz&&!q.quiz.id.startsWith('bank1000-')).length,source:'Banque Kikalmo citée : Wikipédia, Wiktionnaire et descriptions Wikidata. Les corrections donnent les pages sources.',license:'Les adaptations des descriptions suivent la licence de la source : CC BY-SA 4.0 ou CC0, voir data/clue-sources.json.',themes:{}};
const previousIds=new Set(original.filter(q=>q.quiz?.id.startsWith('bank1000-')).map(q=>q.quiz.id));
for(const category of categories){
 const existing=original.filter(q=>q.quiz?.category===category&&!q.quiz.id.startsWith('bank1000-'));
 const seenDescriptions=new Set(),seenAnswers=new Set();
 const facts=byTheme.get(category).filter(f=>{if(seenDescriptions.has(norm(f.description))||seenAnswers.has(norm(f.answer)))return false;seenDescriptions.add(norm(f.description));seenAnswers.add(norm(f.answer));return true;});
 if(facts.length<300)throw Error('Insufficient documented material: '+category+' '+facts.length);
 const used=new Set(),signatures=new Set(),families=new Set();let added=0;
 function add(raw){
  const signature=JSON.stringify([raw.type,raw.prompt,raw.pairs||raw.items||raw.answer]);
  if(signatures.has(signature)||families.has(raw.family))return false;signatures.add(signature);families.add(raw.family);
  const id='bank1000-'+category+'-'+hash(signature);
  const q={id,category,...raw};generated.push({answer:q.answer,theme:'quiz-'+category,wiki:'',hint:'',...(q.aliases?.length?{aliases:q.aliases}:{}),quiz:q});added++;return true;
 }
 const need=1000-existing.length;
 // Compact associations have exactly three short, different descriptions, suitable for the 15-second board.
 const short=facts.map(f=>{const description=f.description.replace(/\.$/,'').split(/[,;]/)[0];return {...f,description,tokens:tokens(description)};}).filter(f=>f.answer.length<=38&&f.description.length>=15&&f.description.length<=45&&f.tokens.size>=4);
 for(let i=0;i<100&&short.length>=3;i++){
  const a=short[i%short.length];const candidates=short.filter(b=>b!==a&&similarity(a.tokens,b.tokens)<.36);
  const b=candidates[(i*7)%candidates.length];if(!b)continue;
  const remaining=candidates.filter(c=>c!==b&&similarity(b.tokens,c.tokens)<.36);
  const c=remaining[(i*13)%remaining.length];if(!c)continue;
  const set=[a,b,c];const pairs=set.map(f=>[f.answer,f.description.replace(/\.$/,'')]);
  add({type:'match',family:'association:'+hash(set.map(f=>f.key).sort().join('|')),prompt:'Relie chaque nom à sa description.',pairs,answer:pairs.map(p=>p.join(' : ')).join(' · '),explain:pairs.map(p=>p.join(' : ')+'.').join(' '),sources:[...new Set(set.map(f=>f.source))]});
 }
 // Chronologies use only explicit release years; ties and long titles are excluded.
 const dated=['cinema','videogames'].includes(category)?facts.flatMap(f=>{const m=f.description.match(/sorti(?:e|s)?(?: en)? (?:le .*? )?((?:18|19|20)\d{2})/i);return m&&f.answer.length<=40?[{...f,year:Number(m[1])}]:[];}):[];
 for(let i=0;i<30&&dated.length>=4;i++){
  const picks=[];for(let j=0;j<dated.length&&picks.length<4;j++){const f=dated[(i*11+j*17)%dated.length];if(!picks.some(p=>p.year===f.year))picks.push(f);}
  if(picks.length!==4)continue;picks.sort((a,b)=>a.year-b.year);const items=picks.map(f=>f.answer);
  add({type:'order',family:'chronology:'+hash(items.join('|')),prompt:category==='cinema'?'Classe ces films par année de sortie, du plus ancien au plus récent.':'Classe ces jeux par année de sortie, du plus ancien au plus récent.',items,answer:items.join(' → '),explain:picks.map(f=>f.answer+' : '+f.year).join(' · ')+'.',sources:picks.map(f=>f.source)});
 }
 // Written responses are reserved for descriptions carrying specific names or dates.
 const precise=facts.filter(f=>f.description.length>=40&&(['editorial','launch-editorial'].includes(f.kind)||['cinema','people','videogames','series','music'].includes(category)&&/\b(?:18|19|20)\d{2}\b/.test(f.description))&&!/^(Espèce|Race|Genre|Famille|Mammifères|Personnage appartenant|Personnage de fiction|Un objet|Un appareil)/.test(f.description));
 for(const f of precise.slice(0,130)){if(added>=need)break;used.add(f.key);add({type:'write',family:'fact:'+f.key,prompt:intros[category]+'\n'+f.description,answer:f.answer,aliases:f.aliases,explain:f.answer+' — '+f.description,sources:[f.source]});}
 // Multiple choice reuses cited definitions. Distractors come from dissimilar facts of the same theme.
 for(const f of facts){
  if(added>=need)break;if(used.has(f.key))continue;
  const distractors=facts.filter(other=>other!==f&&norm(other.answer)!==norm(f.answer)&&!f.aliases.some(a=>norm(a)===norm(other.answer))&&similarity(f.tokens,other.tokens)<.4);
  const selected=[];for(let step=0;step<distractors.length&&selected.length<3;step++){const other=distractors[(parseInt(hash(f.key).slice(0,6),16)+step*31)%distractors.length];if(other&&!selected.some(p=>norm(p.answer)===norm(other.answer))&&!selected.some(p=>p.aliases.some(a=>norm(a)===norm(other.answer))))selected.push(other);}
  if(selected.length<3)continue;
  used.add(f.key);add({type:'qcm',family:'fact:'+f.key,prompt:intros[category]+'\n'+f.description,answer:f.answer,options:[f.answer,...selected.map(d=>d.answer)],explain:f.answer+' — '+f.description,sources:[f.source]});
 }
 // A second association series supplies new combinations when definitions were deliberately excluded.
 for(let i=100;added<need&&i<5000;i++){
  const set=[short[i%short.length],short[(i*7+3)%short.length],short[(i*17+11)%short.length]];
  if(new Set(set.map(f=>f.key)).size<3||set.some((a,j)=>set.some((b,k)=>j!==k&&similarity(a.tokens,b.tokens)>=.36)))continue;
  const pairs=set.map(f=>[f.answer,f.description.replace(/\.$/,'')]);add({type:'match',family:'association:'+hash(set.map(f=>f.key).sort().join('|')),prompt:'Relie chaque nom à sa description.',pairs,answer:pairs.map(p=>p.join(' : ')).join(' · '),explain:pairs.map(p=>p.join(' : ')+'.').join(' '),sources:[...new Set(set.map(f=>f.source))]});
 }
 if(existing.length+added!==1000)throw Error('Incomplete theme '+category+' '+added+' '+facts.length);
 report.themes[category]={total:1000,existing:existing.length,added,documentedFacts:facts.length,formats:Object.fromEntries([...new Set([...existing,...generated.filter(q=>q.quiz.category===category)].map(q=>q.quiz.type))].map(type=>[type,[...existing,...generated.filter(q=>q.quiz.category===category)].filter(q=>q.quiz.type===type).length]))};
}
const preserved=original.filter(q=>!q.quiz?.id.startsWith('bank1000-'));
if(previousIds.size&&(previousIds.size!==generated.length||generated.some(q=>!previousIds.has(q.quiz.id))))throw Error('An existing generated edition differs: append a new reviewed version instead of shifting indices.');
const bank=previousIds.size?original:[...preserved,...generated];
writeFileSync('lib/question-bank.json',JSON.stringify(bank,null,2)+'\n');
const counts=Object.fromEntries(categories.map(c=>['quiz-'+c,bank.filter(q=>q.quiz?.category===c).length]));
counts['quiz-general']=bank.filter(q=>q.quiz).length;counts['quiz-general-qcm']=bank.filter(q=>q.quiz?.type==='qcm').length;counts['quiz-general-rebus']=bank.filter(q=>q.quiz?.type==='rebus').length;
writeFileSync('lib/quiz-bank-info.json',JSON.stringify({version:report.version,counts},null,2)+'\n');
writeFileSync('data/quiz-bank-audit.json',JSON.stringify({...report,total:counts['quiz-general'],added:generated.length},null,2)+'\n');
packQuestionCatalogue();
console.log(JSON.stringify({total:counts['quiz-general'],added:generated.length,themes:report.themes}));
