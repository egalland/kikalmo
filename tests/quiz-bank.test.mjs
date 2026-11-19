import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const bank=JSON.parse(readFileSync('lib/question-bank.json','utf8')),before=JSON.parse(execFileSync('git',['show','HEAD:lib/question-bank.json'],{maxBuffer:40*1024*1024}));
assert.deepEqual(bank.slice(0,before.length),before,'Every published entry keeps its index and content');
const packed=JSON.parse(readFileSync('lib/question-catalogue-packed.json','utf8'));const unpacked=gunzipSync(Buffer.from(packed.gzip,'base64')).toString('utf8');assert.equal(createHash('sha256').update(unpacked).digest('hex'),packed.sha256);assert.deepEqual(JSON.parse(unpacked),bank);
const quiz=bank.filter(q=>q.quiz),info=JSON.parse(readFileSync('lib/quiz-bank-info.json','utf8'));
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^a-z0-9]/g,'');
assert.equal(quiz.length,13000);assert.equal(new Set(quiz.map(q=>q.quiz.id)).size,13000);
const categories=new Set(quiz.map(q=>q.quiz.category));assert.equal(categories.size,13);
for(const category of categories){const pool=quiz.filter(q=>q.quiz.category===category);assert.equal(pool.length,1000,category);assert.equal(info.counts['quiz-'+category],1000);assert.ok(pool.some(q=>q.quiz.type==='qcm'));assert.ok(pool.some(q=>q.quiz.type==='write'));assert.ok(pool.some(q=>q.quiz.type==='match'));}
assert.equal(info.counts['quiz-general'],quiz.length);assert.equal(info.counts['quiz-general-qcm'],quiz.filter(q=>q.quiz.type==='qcm').length);assert.equal(info.counts['quiz-general-rebus'],quiz.filter(q=>q.quiz.type==='rebus').length);
const signatures=new Set(),families=new Set();
for(const entry of quiz.filter(q=>q.quiz.id.startsWith('bank1000-'))){
 const q=entry.quiz;assert.ok(q.answer.trim());assert.equal(q.answer,entry.answer);assert.ok(!q.hint&&!q.clues&&!entry.hint);
 assert.ok(q.sources.length>0&&q.sources.every(url=>/^https:\/\/(fr|en)\.(wikipedia|wiktionary)\.org\//.test(url)));
 const family=q.category+':'+q.family;assert.ok(!families.has(family),'A source family is not duplicated within a theme');families.add(family);
 const key=JSON.stringify([q.category,q.type,q.prompt,q.pairs||q.items||q.answer]);assert.ok(!signatures.has(key));signatures.add(key);
 if(q.type==='qcm'){assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(norm)).size,4);assert.equal(q.options.filter(o=>[q.answer,...q.aliases||[]].some(a=>norm(a)===norm(o))).length,1);}
 if(q.type==='match'){assert.equal(q.pairs.length,3);assert.equal(new Set(q.pairs.map(p=>norm(p[1]))).size,3);assert.ok(q.pairs.every(p=>p[0].length<=38&&p[1].length<=45));}
 if(q.type==='order'){assert.equal(q.items.length,4);assert.equal(new Set(q.items).size,4);const years=[...q.explain.matchAll(/: ((?:18|19|20)\d{2})/g)].map(match=>Number(match[1]));assert.equal(years.length,4);assert.deepEqual(years,[...years].sort((a,b)=>a-b));assert.equal(new Set(years).size,4);}
}
const memory=process.memoryUsage().heapUsed;assert.ok(memory<110*1024*1024,'Catalogue fits the Worker memory budget');
console.log(`Passed quiz catalogue: 13 × 1000, preserved prefix (${before.length}), unique IDs/families, all QCM choices, compact associations, chronologies, citations and exact lobby counts. Heap ${Math.round(memory/1024/1024)} MiB.`);
