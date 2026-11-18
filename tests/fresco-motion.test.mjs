import ts from 'typescript';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const module=async path=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const {softNoise,flameMotion,fireWarmth,lampWarmth}=await module('lib/fresco-motion.ts');
for(let seed=0;seed<20;seed++)for(let time=0;time<120;time+=.2){
 const n=softNoise(time,seed);assert.ok(n>=0&&n<=1);assert.equal(n,softNoise(time,seed),'Seeded motion must be reproducible at a given time');
 const a=flameMotion(seed,time),b=flameMotion(seed,time+1/24);
 assert.ok(a.height>=.62&&a.height<=1.05&&a.opacity>=.22&&a.opacity<=.38);
 assert.ok(Math.abs(a.height-b.height)<.04&&Math.abs(a.sway-b.sway)<.03,'No frame-to-frame flicker or sudden jump');
 assert.ok(fireWarmth(time)>=.78&&fireWarmth(time)<=.98);assert.ok(lampWarmth(seed,time)>=.52&&lampWarmth(seed,time)<=.96);
}
for(let i=1;i<20;i++)assert.ok(Math.abs(softNoise(i-1e-5,9)-softNoise(i+1e-5,9))<1e-5,'Interpolation is continuous across sprite variation boundaries');
const signatures=Array.from({length:30},(_,t)=>JSON.stringify(flameMotion(3,t*2)));
assert.equal(new Set(signatures).size,signatures.length,'The fire must not repeat every two seconds');
const {ADVENT_SPOTS,frescoHatch}=await module('lib/advent-layout.ts');
for(let day=1;day<=24;day++){
 const h=frescoHatch(day),[x,y]=ADVENT_SPOTS[day-1];assert.equal(h.x,x);assert.equal(h.y,y);
 assert.ok(x-h.width/2>=0&&x+h.width/2<=100&&y-h.height/2>=0&&y+h.height/2<=100,'Physical window stays within the fresco');
 const [bx,by]=h.backgroundPosition.split(' ').map(Number.parseFloat),[sx,sy]=h.backgroundSize.split(' ').map(Number.parseFloat);
 assert.ok(Math.abs(sx*h.width/100-100)<1e-8&&Math.abs(sy*h.height/100-100)<1e-8,'Window front uses the same scale as the scene');
 assert.ok(Math.abs(bx/100*(h.width-100)+(x-h.width/2))<1e-8&&Math.abs(by/100*(h.height-100)+(y-h.height/2))<1e-8,'Closed door samples its exact scene patch');
}
console.log('Passed fresco motion: smooth bounded seeded layers, no two-second loop, 24 exact background registrations and complete physical windows.');

const contours=Array.from({length:24},(_,i)=>frescoHatch(i+1));
assert.ok(new Set(contours.map(h=>h.shape)).size>=8,'The fresco uses distinct die-cut prop shapes instead of square tiles');
for(const h of contours){assert.ok(h.clip.startsWith('polygon(')&&h.outline.endsWith('Z'));for(const n of h.outline.match(/-?[0-9.]+/g).map(Number))assert.ok(n>=0&&n<=100,'The flap silhouette stays inside its sampled image patch');}
console.log('Organic props passed: varied closed contours and bounded clipping paths.');

const {lightBreath,moonShine}=await module('lib/fresco-motion.ts');
for(let i=0;i<16;i++){let min=1,max=0;for(let t=0;t<90;t+=.05){const n=lightBreath(i,t);min=Math.min(min,n);max=Math.max(max,n);assert.ok(n>=0&&n<=1);assert.ok(Math.abs(n-lightBreath(i,t+1/24))<.01,'Lights must vary gently between frames');assert.ok(Math.abs(n-lightBreath(i,t+1))<.19,'No one-second flash');}assert.ok(max-min>.5,'Slow breathing remains perceptible');}
for(let t=0;t<100;t+=.1)assert.ok(Math.abs(moonShine(t)-moonShine(t+1))<.09,'Moon shimmer is slow and soft');
console.log('Slow ambience passed: bounded independent lights, gradual moon shimmer and no rapid flash.');

const {FRESCO_LIGHT_SOURCES,FRESCO_CANDLE_PATCHES}=await module('lib/fresco-lights.ts');
assert.equal(FRESCO_LIGHT_SOURCES.length,34,'Every registered light and reflective source is rendered');
assert.equal(new Set(FRESCO_LIGHT_SOURCES.map(l=>l.id)).size,FRESCO_LIGHT_SOURCES.length);
assert.deepEqual([...new Set(FRESCO_LIGHT_SOURCES.map(l=>l.kind))].sort(),['candle','ember','fairy','lantern','reflection','star','tree','window']);
assert.equal(FRESCO_LIGHT_SOURCES.filter(l=>l.kind==='window').length,12,'All miniature houses and their distinct windows are covered');
assert.equal(FRESCO_LIGHT_SOURCES.filter(l=>l.kind==='lantern').length,3);
assert.equal(FRESCO_CANDLE_PATCHES.length,2);
assert.ok(new Set(FRESCO_LIGHT_SOURCES.map(l=>l.delay)).size>25,'Sources do not pulse in unison');
for(const l of FRESCO_LIGHT_SOURCES){assert.ok(l.x>0&&l.x<100&&l.y>0&&l.y<100);assert.ok(l.radius>0&&l.radius<80);assert.ok(l.period>=7.5&&l.period<25,'No rapid blinking');}
for(const c of FRESCO_CANDLE_PATCHES)assert.ok(c.left>=0&&c.top>=0&&c.left+c.width<=1672&&c.top+c.height<=941);
console.log('Complete lighting passed: 34 registered sources, all light families, slow independent phases and two aligned candle flames.');

const {giftChoreography,GIFT_LOOT_MS,GIFT_RECAP_MS}=await module('lib/gift-choreography.ts');
assert.equal(new Set(Array.from({length:24},(_,i)=>giftChoreography(i+1).gesture)).size,4);
for(let day=1;day<=24;day++){
 const g=giftChoreography(day);assert.deepEqual(g,giftChoreography(day));
 assert.ok(g.burstAt>1250&&g.burstAt+95+2*g.stagger+GIFT_LOOT_MS<GIFT_RECAP_MS,'The burst follows the projection and all three rewards settle before the recap');
}
console.log('Gift choreography passed: four daily gestures; actual loot settles before recap.');
